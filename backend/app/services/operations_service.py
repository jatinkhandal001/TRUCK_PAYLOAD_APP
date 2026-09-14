from datetime import datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException

from app.config.database import locations_collection, notifications_collection, shipments_collection, trucks_collection
from app.models.operations_model import LocationUpdate
from app.repositories import shipment_repository
from app.services import notification_service


def add_location(truck_id: str, payload: LocationUpdate, user: dict):
    try:
        object_id = ObjectId(truck_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid truck id") from exc
    if not trucks_collection.find_one({"_id": object_id}):
        raise HTTPException(status_code=404, detail="Truck not found")
    truck = trucks_collection.find_one({"_id": object_id})
    if user.get("role") == "truck_owner" and str(truck.get("owner_id")) != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only update locations for your own trucks")
    document = {"truck_id": truck_id, **payload.model_dump(), "recorded_at": datetime.now(timezone.utc), "recorded_by": str(user["_id"])}
    locations_collection.insert_one(document)
    trucks_collection.update_one({"_id": object_id}, {"$set": {"last_location": {"latitude": payload.latitude, "longitude": payload.longitude, "recorded_at": document["recorded_at"]}}})
    return {**payload.model_dump(), "truck_id": truck_id, "recorded_at": document["recorded_at"]}


def location_history(truck_id: str, limit: int = 50):
    return list(locations_collection.find({"truck_id": truck_id}, {"_id": 0}).sort("recorded_at", -1).limit(limit))


def notifications(user: dict, limit: int = 50):
    return notification_service.list_for_user(str(user["_id"]), limit)


def unread_notification_count(user: dict):
    return {"count": notification_service.unread_count(str(user["_id"]))}


def mark_notification_read(notification_id: str, user: dict):
    try:
        object_id = ObjectId(notification_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid notification id") from exc
    result = notifications_collection.update_one({"_id": object_id, "user_id": str(user["_id"])}, {"$set": {"read": True, "is_read": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"ok": True}


def mark_all_notifications_read(user: dict):
    notifications_collection.update_many({"user_id": str(user["_id"])}, {"$set": {"read": True, "is_read": True}})
    return {"ok": True}


def analytics_summary(user: dict | None = None):
    truck_query = {"owner_id": str(user["_id"])} if user and user.get("role") == "truck_owner" else {}
    trucks = list(trucks_collection.find(truck_query))
    truck_ids = [str(truck["_id"]) for truck in trucks]
    shipments = shipment_repository.get_shipments_for_analytics()
    if user and user.get("role") in ("company_member", "customer"):
        shipments = [item for item in shipments if item.get("customer_id") == str(user["_id"])]
    elif user and user.get("role") == "truck_owner":
        shipments = [item for item in shipments if item.get("truck_id") in truck_ids]
    active_shipments = [item for item in shipments if item.get("status") not in ("cancelled", "delivered")]
    return {
        "total_trucks": len(trucks),
        "on_route_trucks": sum(item.get("status") == "on_route" for item in trucks),
        "available_capacity_kg": round(sum(item.get("capacity", 0) - item.get("current_payload", 0) for item in trucks), 2),
        "reserved_capacity_kg": round(sum(item.get("current_payload", 0) for item in trucks), 2),
        "active_shipments": len(active_shipments),
        "pending_bookings": sum(item.get("status") == "pending" for item in shipments),
        "delivered_shipments": sum(item.get("status") == "delivered" for item in shipments),
        "revenue": round(sum(item.get("fee", 0) for item in shipments if item.get("status") != "cancelled"), 2),
    }