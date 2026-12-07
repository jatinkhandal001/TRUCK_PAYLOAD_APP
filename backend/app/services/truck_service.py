from fastapi import HTTPException, status

from app.models.truck_model import TruckCreate, TruckUpdate
from app.repositories import shipment_repository, truck_repository
from app.utils.helpers import truck_serializer, trucks_serializer


DATE_FIELDS = ("departure_date", "insurance_expiry", "permit_expiry")


def _dates_to_text(data: dict) -> dict:
    for field in DATE_FIELDS:
        if data.get(field) is not None:
            data[field] = data[field].isoformat()
    return data


def create_truck(truck: TruckCreate, user: dict) -> dict:
    existing = truck_repository.get_truck_by_number(truck.truck_number)
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Truck number '{truck.truck_number}' already exists",
        )

    truck_data = _dates_to_text(truck.model_dump())
    truck_data["current_payload"] = 0  # every new truck starts empty
    truck_data["owner_id"] = str(user["_id"])

    created = truck_repository.create_truck(truck_data)
    return truck_serializer(created)


def get_all_trucks(
    status_filter: str | None = None,
    search: str | None = None,
    origin: str | None = None,
    destination: str | None = None,
    truck_type: str | None = None,
    owner_id: str | None = None,
    driver_id: str | None = None,
    max_rate_per_kg: float | None = None,
    min_available_capacity: float | None = None,
    departure_date: str | None = None,
) -> list:
    trucks = truck_repository.get_all_trucks(
        status=status_filter,
        search=search,
        origin=origin,
        destination=destination,
        truck_type=truck_type,
        owner_id=owner_id,
        driver_id=driver_id,
        max_rate_per_kg=max_rate_per_kg,
        min_available_capacity=min_available_capacity,
        departure_date=departure_date,
    )
    return trucks_serializer(trucks)


def get_truck_by_id(truck_id: str, user: dict | None = None) -> dict:
    truck = truck_repository.get_truck_by_id(truck_id)
    if not truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Truck with id '{truck_id}' not found",
        )
    if user and user.get("role") == "driver" and str(truck.get("driver_id")) != str(user["_id"]):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your assigned truck",
        )
    return truck_serializer(truck)


def update_truck(truck_id: str, truck_update: TruckUpdate, user: dict) -> dict:
    existing_truck = truck_repository.get_truck_by_id(truck_id)
    if not existing_truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Truck with id '{truck_id}' not found",
        )
    if user.get("role") == "driver" and str(existing_truck.get("driver_id")) != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only manage your assigned truck")

    update_data = _dates_to_text({k: v for k, v in truck_update.model_dump().items() if v is not None})

    if not update_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided to update",
        )

    # Rule: updating a truck should not create duplicate truck numbers
    if "truck_number" in update_data:
        duplicate = truck_repository.get_truck_by_number(update_data["truck_number"])
        if duplicate and str(duplicate["_id"]) != truck_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Truck number '{update_data['truck_number']}' already exists",
            )

    # Rule: capacity can never be shrunk below what's already booked by
    # confirmed shipments (current_payload), since that space is spoken for.
    if "capacity" in update_data:
        if update_data["capacity"] < existing_truck.get("current_payload", 0):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    "capacity cannot be reduced below the "
                    f"{existing_truck.get('current_payload', 0)}kg already booked on this truck"
                ),
            )

    updated = truck_repository.update_truck(truck_id, update_data)
    return truck_serializer(updated)


def delete_truck(truck_id: str, user: dict) -> None:
    existing_truck = truck_repository.get_truck_by_id(truck_id)
    if not existing_truck:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Truck with id '{truck_id}' not found",
        )
    if user.get("role") == "driver" and str(existing_truck.get("driver_id")) != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only manage your assigned truck")

    dependent_shipments = shipment_repository.get_shipments_for_truck(truck_id)
    active_shipments = [
        shipment for shipment in dependent_shipments
        if shipment.get("status") not in ("cancelled", "rejected", "delivered", "completed")
    ]
    if active_shipments:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete a truck that has active shipments booked on it",
        )

    deleted = truck_repository.delete_truck(truck_id)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete truck",
        )
