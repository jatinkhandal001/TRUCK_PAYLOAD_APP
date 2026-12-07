from datetime import date, datetime, timedelta, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException

from app.config.database import locations_collection, notifications_collection, shipments_collection, trucks_collection
from app.models.operations_model import LocationUpdate
from app.repositories import shipment_repository, truck_repository
from app.services import notification_service


def add_location(truck_id: str, payload: LocationUpdate, user: dict):
    try:
        object_id = ObjectId(truck_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid truck id") from exc
    if not trucks_collection.find_one({"_id": object_id}):
        raise HTTPException(status_code=404, detail="Truck not found")
    truck = trucks_collection.find_one({"_id": object_id})
    if user.get("role") == "driver" and str(truck.get("driver_id")) != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only update locations for your assigned truck")
    document = {"truck_id": truck_id, **payload.model_dump(), "recorded_at": datetime.now(timezone.utc), "recorded_by": str(user["_id"])}
    locations_collection.insert_one(document)
    trucks_collection.update_one({"_id": object_id}, {"$set": {"last_location": {"latitude": payload.latitude, "longitude": payload.longitude, "recorded_at": document["recorded_at"]}}})
    return {**payload.model_dump(), "truck_id": truck_id, "recorded_at": document["recorded_at"]}


def location_history(truck_id: str, limit: int, user: dict):
    truck = truck_repository.get_truck_by_id(truck_id)
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")
    if user.get("role") == "driver" and str(truck.get("driver_id")) != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only view your assigned truck location")
    if user.get("role") == "company_member":
        bookings = shipment_repository.get_all_shipments(
            truck_id=truck_id, customer_id=str(user["_id"])
        )
        if not bookings:
            raise HTTPException(status_code=403, detail="You can only track trucks booked by your company")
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
    truck_query = {"driver_id": str(user["_id"])} if user and user.get("role") == "driver" else {}
    # Marketplace users must not obtain global fleet metrics through an API
    # intended for operational dashboards.
    if user and user.get("role") == "company_member":
        truck_query = {"_id": {"$exists": False}}
    trucks = list(trucks_collection.find(truck_query))
    truck_ids = [str(truck["_id"]) for truck in trucks]
    shipments = shipment_repository.get_shipments_for_analytics()
    if user and user.get("role") in ("company_member",):
        shipments = [item for item in shipments if item.get("customer_id") == str(user["_id"])]
    elif user and user.get("role") == "driver":
        shipments = [item for item in shipments if item.get("truck_id") in truck_ids]
    active_shipments = [item for item in shipments if item.get("status") in ("pending", "confirmed", "in_transit")]
    now = datetime.now(timezone.utc)
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    active_trucks = [item for item in trucks if item.get("status") in ("active", "on_route")]

    def is_stale(truck: dict) -> bool:
        recorded_at = truck.get("last_location", {}).get("recorded_at")
        if not recorded_at:
            return True
        if recorded_at.tzinfo is None:
            recorded_at = recorded_at.replace(tzinfo=timezone.utc)
        return (now - recorded_at).total_seconds() > 20 * 60

    stale_gps_trucks = [item for item in active_trucks if is_stale(item)]
    available_trucks = [
        item for item in active_trucks
        if item.get("capacity", 0) > item.get("current_payload", 0)
    ]
    active_driver_ids = {item.get("driver_id") for item in active_trucks if item.get("driver_id")}
    today_revenue = sum(
        item.get("fee", 0) for item in shipments
        if item.get("status") not in ("cancelled", "rejected")
        and isinstance(item.get("created_at"), datetime)
        and item["created_at"].replace(tzinfo=item["created_at"].tzinfo or timezone.utc) >= today_start
    )
    attention = []
    pending_count = sum(item.get("status") == "pending" for item in shipments)
    if pending_count:
        attention.append({"kind": "booking", "title": f"{pending_count} booking{'' if pending_count == 1 else 's'} awaiting approval", "detail": "Review customer capacity requests before dispatch.", "action_path": "/shipments"})
    if stale_gps_trucks:
        attention.append({"kind": "tracking", "title": f"{len(stale_gps_trucks)} truck{'' if len(stale_gps_trucks) == 1 else 's'} need a GPS update", "detail": "No location was received in the last 20 minutes.", "action_path": "/tracking"})
    maintenance_count = sum(item.get("status") == "maintenance" for item in trucks)
    if maintenance_count:
        attention.append({"kind": "maintenance", "title": f"{maintenance_count} truck{'' if maintenance_count == 1 else 's'} in maintenance", "detail": "These vehicles are unavailable for new bookings.", "action_path": "/trucks"})
    truck_numbers = {str(t["_id"]): t.get("truck_number") for t in trucks}
    revenue_by_truck = {}
    for item in shipments:
        if item.get("status") in ("cancelled", "rejected") or item.get("truck_id") not in truck_numbers:
            continue
        revenue_by_truck[item["truck_id"]] = revenue_by_truck.get(item["truck_id"], 0) + item.get("fee", 0)
    top_trucks = [
        {"truck_id": tid, "truck_number": truck_numbers[tid], "revenue": round(amount, 2)}
        for tid, amount in sorted(revenue_by_truck.items(), key=lambda pair: pair[1], reverse=True)[:5]
    ]
    today = now.date()
    trend_days = [today - timedelta(days=offset) for offset in range(6, -1, -1)]
    trend = {day.isoformat(): 0.0 for day in trend_days}
    for item in shipments:
        created = item.get("created_at")
        if isinstance(created, datetime) and item.get("status") not in ("cancelled", "rejected") and created.date().isoformat() in trend:
            trend[created.date().isoformat()] += item.get("fee", 0)
    revenue_trend = [{"date": day, "revenue": round(amount, 2)} for day, amount in trend.items()]

    expiring = []
    for truck in trucks:
        for field, label in (("insurance_expiry", "insurance"), ("permit_expiry", "permit")):
            raw = truck.get(field)
            if not raw:
                continue
            try:
                days_left = (date.fromisoformat(raw) - today).days
            except ValueError:
                continue
            if days_left <= 30:
                expiring.append((truck.get("truck_number"), label, days_left))
    if expiring:
        worst = min(expiring, key=lambda entry: entry[2])
        attention.append({"kind": "documents", "title": f"{len(expiring)} document{'' if len(expiring) == 1 else 's'} expired or expiring soon", "detail": f"{worst[0]} {worst[1]} " + (f"expires in {worst[2]} days." if worst[2] >= 0 else f"expired {-worst[2]} days ago."), "action_path": "/trucks"})
    return {
        "revenue_trend": revenue_trend,
        "top_trucks": top_trucks,
        "total_trucks": len(trucks),
        "available_trucks": len(available_trucks),
        "on_route_trucks": sum(item.get("status") == "on_route" for item in trucks),
        "maintenance_trucks": maintenance_count,
        "total_capacity_kg": round(sum(item.get("capacity", 0) for item in trucks), 2),
        "available_capacity_kg": round(sum(item.get("capacity", 0) - item.get("current_payload", 0) for item in trucks), 2),
        "reserved_capacity_kg": round(sum(item.get("current_payload", 0) for item in trucks), 2),
        "active_shipments": len(active_shipments),
        "pending_bookings": pending_count,
        "delivered_shipments": sum(item.get("status") == "delivered" for item in shipments),
        "revenue": round(sum(item.get("fee", 0) for item in shipments if item.get("status") != "cancelled"), 2),
        "today_revenue": round(today_revenue, 2),
        "active_drivers": len(active_driver_ids),
        "stale_gps_trucks": len(stale_gps_trucks),
        "attention": attention,
    }
