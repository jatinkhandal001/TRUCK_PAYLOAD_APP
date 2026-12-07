from datetime import datetime, timezone

from fastapi import HTTPException, status

from app.models.shipment_model import BookingType, ShipmentCreate, ShipmentStatus
from app.repositories import shipment_repository, truck_repository
from app.services.notification_service import notify_user
from app.utils.helpers import shipment_serializer, shipments_serializer


def _release_reserved_capacity(shipment: dict) -> None:
    released = truck_repository.adjust_payload(shipment["truck_id"], -shipment["weight_kg"])
    if not released:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Booking status changed, but reserved truck capacity could not be released",
        )


def create_shipment(shipment: ShipmentCreate, user: dict) -> dict:
    truck = truck_repository.get_truck_by_id(shipment.truck_id)
    if not truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Truck with id '{shipment.truck_id}' not found",
        )
    if truck.get("status") not in ("active", "on_route"):
        raise HTTPException(status_code=400, detail="This truck is not currently available for booking")

    available = truck.get("capacity", 0) - truck.get("current_payload", 0)
    requested_weight = shipment.requested_capacity or shipment.weight_kg
    weight = available if shipment.booking_type == BookingType.full else requested_weight
    if not weight or weight > available:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"Only {available}kg available on this truck, "
                f"cannot book {weight}kg"
            ),
        )

    # This is the core of the partnership pricing model: each company pays
    # for exactly the kg it uses, at the truck's per-kg rate. If a second
    # company books the remaining space, it pays the same rate for its own
    # share — so the fee is automatically proportional to payload share,
    # with no separate "split" calculation needed.
    fee = round(weight * truck.get("rate_per_kg", 0), 2)

    if shipment.pickup_date and shipment.pickup_date < datetime.now(timezone.utc).date():
        raise HTTPException(status_code=400, detail="Pickup date cannot be in the past")

    shipment_data = {
        "cargo_description": (shipment.cargo_description or "").strip() or None,
        "pickup_date": shipment.pickup_date.isoformat() if shipment.pickup_date else None,
        "truck_id": shipment.truck_id,
        # Company members cannot impersonate another customer by changing
        # client-controlled request fields.
        "company": user.get("name", "Company member") if user.get("role") == "company_member" else shipment.company,
        "weight_kg": weight,
        "fee": fee,
        "status": ShipmentStatus.pending.value if user.get("role") in ("company_member",) else ShipmentStatus.confirmed.value,
        "booking_type": shipment.booking_type.value,
        "customer_id": str(user["_id"]) if user.get("role") == "company_member" else (shipment.customer_id or str(user["_id"])),
        "created_at": datetime.now(timezone.utc),
    }
    shipment_data["history"] = [{"status": shipment_data["status"], "at": shipment_data["created_at"]}]

    # Reserve first using a conditional update so simultaneous bookings cannot
    # push the truck beyond its available capacity.
    updated_truck = truck_repository.reserve_payload(shipment.truck_id, weight)
    if not updated_truck:
        raise HTTPException(status_code=409, detail="This truck was just booked by another customer; try again")

    try:
        created = shipment_repository.create_shipment(shipment_data)
    except Exception:
        # A failed insert must not leave capacity reserved forever.
        truck_repository.adjust_payload(shipment.truck_id, -weight)
        raise
    customer_id = shipment_data["customer_id"]
    owner_id = truck.get("owner_id")
    if shipment_data["status"] == ShipmentStatus.pending.value:
        notify_user(owner_id, "New booking request", f"{shipment_data['company']} requested {weight}kg on {truck.get('truck_number')}", "booking", str(created["_id"]))
        notify_user(customer_id, "Booking request submitted", f"Your request for {weight}kg on {truck.get('truck_number')} is waiting for approval.", "booking", str(created["_id"]))
    else:
        notify_user(customer_id, "Booking confirmed", f"Your booking for {weight}kg on {truck.get('truck_number')} is confirmed.", "booking", str(created["_id"]))
    if updated_truck.get("current_payload", 0) >= updated_truck.get("capacity", 0):
        notify_user(owner_id, "Truck is fully booked", f"{truck.get('truck_number')} has reached maximum capacity.", "truck", shipment.truck_id)

    return shipment_serializer(created, updated_truck)


def decide_booking(shipment_id: str, accepted: bool, user: dict, reason: str | None = None) -> dict:
    shipment = shipment_repository.get_shipment_by_id(shipment_id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Booking not found")
    truck = truck_repository.get_truck_by_id(shipment["truck_id"])
    if not truck or (user.get("role") == "driver" and str(truck.get("driver_id")) != str(user["_id"])):
        raise HTTPException(status_code=403, detail="You can only decide bookings for your own trucks")
    if shipment.get("status") != ShipmentStatus.pending.value:
        raise HTTPException(status_code=400, detail="Only pending booking requests can be decided")

    new_status = ShipmentStatus.confirmed.value if accepted else ShipmentStatus.rejected.value
    updated = shipment_repository.transition_shipment_status(
        shipment_id, ShipmentStatus.pending.value, new_status,
        extra={"decision_reason": reason.strip()} if reason and reason.strip() else None,
    )
    if not updated:
        raise HTTPException(status_code=409, detail="This booking was already updated")
    if not accepted:
        _release_reserved_capacity(shipment)
    notify_user(shipment.get("customer_id"), "Booking confirmed" if accepted else "Booking rejected", f"Your booking request for {shipment.get('weight_kg')}kg was {new_status}." + (f" Reason: {reason.strip()}" if reason and reason.strip() else ""), "booking", shipment_id)
    return shipment_serializer(updated, truck_repository.get_truck_by_id(shipment["truck_id"]))


def get_all_shipments(truck_id: str | None = None, company: str | None = None, user: dict | None = None) -> list:
    customer_id = None
    truck_ids = None
    if user and user.get("role") == "company_member":
        customer_id = str(user["_id"])
    elif user and user.get("role") == "driver":
        truck_ids = [str(truck["_id"]) for truck in truck_repository.get_all_trucks(driver_id=str(user["_id"]))]
    shipments = shipment_repository.get_all_shipments(truck_id=truck_id, company=company, customer_id=customer_id, truck_ids=truck_ids)

    trucks_by_id = truck_repository.get_trucks_by_ids(
        list({shipment["truck_id"] for shipment in shipments})
    )
    results = [
        (shipment, trucks_by_id[shipment["truck_id"]])
        for shipment in shipments
        if shipment["truck_id"] in trucks_by_id
    ]

    return shipments_serializer(results)


def get_shipment_by_id(shipment_id: str, user: dict | None = None) -> dict:
    shipment = shipment_repository.get_shipment_by_id(shipment_id)
    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Shipment with id '{shipment_id}' not found",
        )

    truck = truck_repository.get_truck_by_id(shipment["truck_id"])
    if not truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="The truck for this shipment no longer exists",
        )

    if user and user.get("role") == "company_member" and shipment.get("customer_id") != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only view your own bookings")
    if user and user.get("role") == "driver" and str(truck.get("driver_id")) != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only view shipments for your assigned truck")
    return shipment_serializer(shipment, truck)


def cancel_shipment(shipment_id: str, user: dict) -> dict:
    shipment = shipment_repository.get_shipment_by_id(shipment_id)
    if not shipment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Shipment with id '{shipment_id}' not found",
        )
    truck = truck_repository.get_truck_by_id(shipment["truck_id"])
    owns_booking = shipment.get("customer_id") == str(user["_id"])
    if user.get("role") != "admin" and not owns_booking:
        raise HTTPException(status_code=403, detail="You can only cancel your own bookings")

    if shipment.get("status") not in (ShipmentStatus.pending.value, ShipmentStatus.confirmed.value):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only pending or confirmed bookings can be cancelled",
        )

    updated_shipment = shipment_repository.transition_shipment_status(
        shipment_id, shipment["status"], ShipmentStatus.cancelled.value
    )
    if not updated_shipment:
        raise HTTPException(status_code=409, detail="This booking was already updated")
    # Free capacity only after this request wins the status transition.
    _release_reserved_capacity(shipment)
    notify_user(truck.get("owner_id") if truck else None, "Booking cancelled", f"{shipment.get('company')} cancelled their booking on {truck.get('truck_number') if truck else 'your truck'}.", "booking", shipment_id)
    notify_user(shipment.get("customer_id"), "Booking cancelled", f"Your booking on {truck.get('truck_number') if truck else 'the truck'} was cancelled.", "booking", shipment_id)
    truck = truck_repository.get_truck_by_id(shipment["truck_id"])

    return shipment_serializer(updated_shipment, truck)


def update_status(shipment_id: str, new_status: ShipmentStatus, user: dict) -> dict:
    shipment = shipment_repository.get_shipment_by_id(shipment_id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Shipment not found")
    current_status = shipment.get("status")
    truck = truck_repository.get_truck_by_id(shipment["truck_id"])
    if user.get("role") == "driver" and (not truck or str(truck.get("driver_id")) != str(user["_id"])):
        raise HTTPException(status_code=403, detail="You can only update shipments on your own trucks")
    allowed_transitions = {
        ShipmentStatus.pending.value: {ShipmentStatus.confirmed.value, ShipmentStatus.rejected.value, ShipmentStatus.cancelled.value},
        ShipmentStatus.confirmed.value: {ShipmentStatus.in_transit.value, ShipmentStatus.cancelled.value},
        ShipmentStatus.in_transit.value: {ShipmentStatus.delivered.value},
    }
    if new_status.value not in allowed_transitions.get(current_status, set()):
        raise HTTPException(status_code=400, detail="This shipment status transition is not allowed")
    if user.get("role") == "driver" and (current_status, new_status.value) not in {
        (ShipmentStatus.confirmed.value, ShipmentStatus.in_transit.value),
        (ShipmentStatus.in_transit.value, ShipmentStatus.delivered.value),
    }:
        raise HTTPException(status_code=403, detail="Drivers can only progress confirmed shipments")
    updated = shipment_repository.transition_shipment_status(shipment_id, current_status, new_status.value)
    if not updated:
        raise HTTPException(status_code=409, detail="This shipment was already updated")
    if new_status.value in (ShipmentStatus.rejected.value, ShipmentStatus.cancelled.value, ShipmentStatus.delivered.value):
        _release_reserved_capacity(shipment)
    notify_user(shipment.get("customer_id"), "Booking status updated", f"Your booking is now {new_status.value.replace('_', ' ')}.", "booking", shipment_id)
    truck = truck_repository.get_truck_by_id(updated["truck_id"])
    return shipment_serializer(updated, truck)
