import re
from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId

from app.config.database import shipments_collection


def create_shipment(shipment_data: dict):
    result = shipments_collection.insert_one(shipment_data)
    return shipments_collection.find_one({"_id": result.inserted_id})


def get_all_shipments(truck_id: str | None = None, company: str | None = None, customer_id: str | None = None, truck_ids: list[str] | None = None):
    query = {}
    if truck_id:
        query["truck_id"] = truck_id
    if company:
        query["company"] = {"$regex": f"^{re.escape(company.strip())}$", "$options": "i"}
    if customer_id:
        query["customer_id"] = customer_id
    if truck_ids is not None:
        if truck_id and truck_id not in truck_ids:
            return []
        query["truck_id"] = {"$in": [truck_id] if truck_id else truck_ids}
    return list(shipments_collection.find(query))


def get_shipments_for_truck(truck_id: str):
    try:
        truck_object_id = ObjectId(truck_id)
    except InvalidId:
        return get_all_shipments(truck_id=truck_id)

    return list(shipments_collection.find({"truck_id": {"$in": [truck_id, truck_object_id]}}))


def get_shipment_by_id(shipment_id: str):
    try:
        object_id = ObjectId(shipment_id)
    except InvalidId:
        return None
    return shipments_collection.find_one({"_id": object_id})


def update_shipment_status(shipment_id: str, status: str):
    try:
        object_id = ObjectId(shipment_id)
    except InvalidId:
        return None
    shipments_collection.update_one({"_id": object_id}, {"$set": {"status": status}})
    return shipments_collection.find_one({"_id": object_id})


def transition_shipment_status(shipment_id: str, expected_status: str, new_status: str, extra: dict | None = None):
    """Change status only when it is still in the expected state.

    This prevents two requests from both cancelling/rejecting the same booking
    and releasing its capacity twice.
    """
    try:
        object_id = ObjectId(shipment_id)
    except InvalidId:
        return None
    result = shipments_collection.find_one_and_update(
        {"_id": object_id, "status": expected_status},
        {"$set": {"status": new_status, **(extra or {})}, "$push": {"history": {"status": new_status, "at": datetime.now(timezone.utc)}}},
        return_document=True,
    )
    return result


def get_shipments_for_analytics():
    return list(shipments_collection.find())
