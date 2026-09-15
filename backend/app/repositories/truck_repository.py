from bson import ObjectId
from bson.errors import InvalidId

from app.config.database import trucks_collection


def create_truck(truck_data: dict):
    result = trucks_collection.insert_one(truck_data)
    return trucks_collection.find_one({"_id": result.inserted_id})


def get_all_trucks(
    status: str | None = None,
    search: str | None = None,
    origin: str | None = None,
    destination: str | None = None,
    truck_type: str | None = None,
    owner_id: str | None = None,
    driver_id: str | None = None,
    max_rate_per_kg: float | None = None,
    min_available_capacity: float | None = None,
):
    query = {}

    if status:
        query["status"] = status

    if search:
        query["$or"] = [
            {"truck_number": {"$regex": search, "$options": "i"}},
            {"company": {"$regex": search, "$options": "i"}},
            {"origin": {"$regex": search, "$options": "i"}},
            {"destination": {"$regex": search, "$options": "i"}},
            {"driver_id": {"$regex": search, "$options": "i"}},
        ]

    if origin:
        query["origin"] = {"$regex": f"^{origin}$", "$options": "i"}

    if destination:
        query["destination"] = {"$regex": f"^{destination}$", "$options": "i"}

    if truck_type:
        query["truck_type"] = {"$regex": f"^{truck_type}$", "$options": "i"}

    if owner_id:
        query["owner_id"] = owner_id
    if driver_id:
        query["driver_id"] = driver_id

    if max_rate_per_kg is not None:
        query["rate_per_kg"] = {"$lte": max_rate_per_kg}

    trucks = list(trucks_collection.find(query))

    # available_capacity = capacity - current_payload isn't a stored field,
    # so this filter is applied in Python after the DB query rather than
    # as a Mongo query condition.
    if min_available_capacity is not None:
        trucks = [
            t for t in trucks
            if (t.get("capacity", 0) - t.get("current_payload", 0)) >= min_available_capacity
        ]

    return trucks


def get_truck_by_id(truck_id: str):
    try:
        object_id = ObjectId(truck_id)
    except InvalidId:
        return None
    return trucks_collection.find_one({"_id": object_id})


def get_truck_by_number(truck_number: str):
    return trucks_collection.find_one({"truck_number": truck_number})


def update_truck(truck_id: str, update_data: dict):
    try:
        object_id = ObjectId(truck_id)
    except InvalidId:
        return None

    trucks_collection.update_one({"_id": object_id}, {"$set": update_data})
    return trucks_collection.find_one({"_id": object_id})


def adjust_payload(truck_id: str, delta_kg: float):
    """
    Increase (delta_kg > 0) or decrease (delta_kg < 0) a truck's
    current_payload atomically. Used when shipments are booked or
    cancelled, so this is the ONLY place current_payload changes
    after truck creation.
    """
    try:
        object_id = ObjectId(truck_id)
    except InvalidId:
        return None

    trucks_collection.update_one(
        {"_id": object_id}, {"$inc": {"current_payload": delta_kg}}
    )
    return trucks_collection.find_one({"_id": object_id})


def reserve_payload(truck_id: str, weight_kg: float):
    """Reserve capacity only if the truck can still hold the booking."""
    try:
        object_id = ObjectId(truck_id)
    except InvalidId:
        return None

    result = trucks_collection.update_one(
        {
            "_id": object_id,
            "$expr": {"$lte": [{"$add": ["$current_payload", weight_kg]}, "$capacity"]},
        },
        {"$inc": {"current_payload": weight_kg}},
    )
    if result.modified_count != 1:
        return None
    return trucks_collection.find_one({"_id": object_id})


def delete_truck(truck_id: str) -> bool:
    try:
        object_id = ObjectId(truck_id)
    except InvalidId:
        return False

    result = trucks_collection.delete_one({"_id": object_id})
    return result.deleted_count == 1
