def truck_serializer(truck) -> dict:
    """
    Convert a raw MongoDB truck document into a plain dict matching
    TruckResponse, converting ObjectId -> string and deriving
    available_capacity (capacity minus whatever's already booked).
    """
    capacity = truck.get("capacity", 0)
    current_payload = truck.get("current_payload", 0)

    return {
        "id": str(truck["_id"]),
        "truck_number": truck.get("truck_number"),
        "truck_type": truck.get("truck_type"),
        "capacity": capacity,
        "current_payload": current_payload,
        "available_capacity": capacity - current_payload,
        "status": truck.get("status"),
        "driver_id": truck.get("driver_id"),
        "origin": truck.get("origin"),
        "destination": truck.get("destination"),
        "rate_per_kg": truck.get("rate_per_kg"),
        "company": truck.get("company"),
        "owner_id": str(truck["owner_id"]) if truck.get("owner_id") else None,
    }


def trucks_serializer(trucks) -> list:
    return [truck_serializer(truck) for truck in trucks]


def shipment_serializer(shipment, truck) -> dict:
    """
    Convert a raw MongoDB shipment document into a plain dict matching
    ShipmentResponse. Pulls origin/destination/truck_number from the
    parent truck so the frontend doesn't need a second lookup per row.
    """
    return {
        "id": str(shipment["_id"]),
        "truck_id": shipment.get("truck_id"),
        "company": shipment.get("company"),
        "weight_kg": shipment.get("weight_kg"),
        "booking_type": shipment.get("booking_type", "partial"),
        "customer_id": shipment.get("customer_id"),
        "fee": shipment.get("fee"),
        "status": shipment.get("status"),
        "origin": truck.get("origin"),
        "destination": truck.get("destination"),
        "truck_number": truck.get("truck_number"),
    }


def shipments_serializer(shipments_with_trucks) -> list:
    return [shipment_serializer(s, t) for s, t in shipments_with_trucks]
