from datetime import date, datetime, timezone

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException

from app.config.database import (
    audit_logs_collection,
    expenses_collection,
    favorites_collection,
    locations_collection,
    maintenance_collection,
    notifications_collection,
    reviews_collection,
    shipments_collection,
    users_collection,
)
from app.repositories import shipment_repository, truck_repository


def _truck_or_404(truck_id: str) -> dict:
    truck = truck_repository.get_truck_by_id(truck_id)
    if not truck:
        raise HTTPException(status_code=404, detail="Truck not found")
    return truck


def _clean(document: dict) -> dict:
    result = {k: v for k, v in document.items() if k != "_id"}
    result["id"] = str(document["_id"])
    for key, value in result.items():
        if isinstance(value, date) and not isinstance(value, datetime):
            result[key] = value.isoformat()
    return result


# ---- maintenance -----------------------------------------------------------
def add_maintenance(truck_id: str, payload, user: dict) -> dict:
    _truck_or_404(truck_id)
    document = {
        "truck_id": truck_id,
        "description": payload.description.strip(),
        "cost": payload.cost,
        "service_date": payload.service_date.isoformat(),
        "next_service_date": payload.next_service_date.isoformat() if payload.next_service_date else None,
        "created_by": str(user["_id"]),
        "created_at": datetime.now(timezone.utc),
    }
    document["_id"] = maintenance_collection.insert_one(document).inserted_id
    return _clean(document)


def list_maintenance(truck_id: str) -> list[dict]:
    _truck_or_404(truck_id)
    return [_clean(d) for d in maintenance_collection.find({"truck_id": truck_id}).sort("service_date", -1)]


# ---- expenses / profit -----------------------------------------------------
def add_expense(truck_id: str, payload, user: dict) -> dict:
    _truck_or_404(truck_id)
    document = {
        "truck_id": truck_id,
        "category": payload.category,
        "amount": payload.amount,
        "note": (payload.note or "").strip(),
        "expense_date": payload.expense_date.isoformat(),
        "created_by": str(user["_id"]),
        "created_at": datetime.now(timezone.utc),
    }
    document["_id"] = expenses_collection.insert_one(document).inserted_id
    return _clean(document)


def expense_report(truck_id: str) -> dict:
    _truck_or_404(truck_id)
    expenses = [_clean(d) for d in expenses_collection.find({"truck_id": truck_id}).sort("expense_date", -1)]
    revenue = sum(
        s.get("fee", 0)
        for s in shipment_repository.get_all_shipments(truck_id=truck_id)
        if s.get("status") in ("confirmed", "in_transit", "delivered", "completed")
    )
    total = sum(e["amount"] for e in expenses)
    by_category: dict[str, float] = {}
    for e in expenses:
        by_category[e["category"]] = round(by_category.get(e["category"], 0) + e["amount"], 2)
    return {
        "expenses": expenses,
        "total_expenses": round(total, 2),
        "revenue": round(revenue, 2),
        "profit": round(revenue - total, 2),
        "by_category": by_category,
    }


def delete_record(collection, record_id: str) -> dict:
    try:
        oid = ObjectId(record_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid id") from exc
    if collection.delete_one({"_id": oid}).deleted_count != 1:
        raise HTTPException(status_code=404, detail="Record not found")
    return {"ok": True}


# ---- reviews ---------------------------------------------------------------
def add_review(shipment_id: str, payload, user: dict) -> dict:
    shipment = shipment_repository.get_shipment_by_id(shipment_id)
    if not shipment:
        raise HTTPException(status_code=404, detail="Booking not found")
    if shipment.get("customer_id") != str(user["_id"]):
        raise HTTPException(status_code=403, detail="You can only review your own bookings")
    if shipment.get("status") not in ("delivered", "completed"):
        raise HTTPException(status_code=400, detail="You can review a booking once it is delivered")
    if reviews_collection.find_one({"shipment_id": shipment_id}):
        raise HTTPException(status_code=409, detail="This booking has already been reviewed")
    document = {
        "shipment_id": shipment_id,
        "truck_id": shipment["truck_id"],
        "user_id": str(user["_id"]),
        "author": user.get("name", "Customer"),
        "rating": payload.rating,
        "comment": (payload.comment or "").strip(),
        "created_at": datetime.now(timezone.utc),
    }
    document["_id"] = reviews_collection.insert_one(document).inserted_id
    return _clean(document)


def truck_reviews(truck_id: str) -> dict:
    _truck_or_404(truck_id)
    reviews = [_clean(d) for d in reviews_collection.find({"truck_id": truck_id}).sort("created_at", -1).limit(50)]
    average = round(sum(r["rating"] for r in reviews) / len(reviews), 2) if reviews else None
    return {"average": average, "count": len(reviews), "reviews": reviews}


def reviewed_shipment_ids(user: dict) -> list[str]:
    return [r["shipment_id"] for r in reviews_collection.find({"user_id": str(user["_id"])}, {"shipment_id": 1})]


# ---- favorites -------------------------------------------------------------
def list_favorites(user: dict) -> list[str]:
    return [f["truck_id"] for f in favorites_collection.find({"user_id": str(user["_id"])})]


def toggle_favorite(truck_id: str, user: dict) -> dict:
    _truck_or_404(truck_id)
    query = {"user_id": str(user["_id"]), "truck_id": truck_id}
    if favorites_collection.find_one(query):
        favorites_collection.delete_one(query)
        return {"favorite": False}
    favorites_collection.insert_one({**query, "created_at": datetime.now(timezone.utc)})
    return {"favorite": True}


# ---- audit log -------------------------------------------------------------
def list_audit(limit: int) -> list[dict]:
    items = audit_logs_collection.find().sort("created_at", -1).limit(limit)
    actors = {}
    result = []
    for item in items:
        actor_id = item.get("actor_id")
        if actor_id not in actors:
            try:
                actor = users_collection.find_one({"_id": ObjectId(actor_id)})
            except (InvalidId, TypeError):
                actor = None
            actors[actor_id] = actor.get("name") if actor else actor_id
        result.append({**_clean(item), "actor_name": actors[actor_id]})
    return result


# ---- notifications ---------------------------------------------------------
def delete_notification(notification_id: str, user: dict) -> dict:
    try:
        oid = ObjectId(notification_id)
    except InvalidId as exc:
        raise HTTPException(status_code=400, detail="Invalid notification id") from exc
    if notifications_collection.delete_one({"_id": oid, "user_id": str(user["_id"])}).deleted_count != 1:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"ok": True}


def clear_notifications(user: dict) -> dict:
    result = notifications_collection.delete_many({"user_id": str(user["_id"])})
    return {"deleted": result.deleted_count}


# ---- public tracking -------------------------------------------------------
def public_tracking(shipment_id: str) -> dict:
    shipment = shipment_repository.get_shipment_by_id(shipment_id)
    truck = truck_repository.get_truck_by_id(shipment["truck_id"]) if shipment else None
    if not shipment or not truck:
        raise HTTPException(status_code=404, detail="Tracking reference not found")
    last = locations_collection.find_one({"truck_id": shipment["truck_id"]}, {"_id": 0}, sort=[("recorded_at", -1)])
    return {
        "reference": str(shipment["_id"]),
        "status": shipment.get("status"),
        "truck_number": truck.get("truck_number"),
        "origin": truck.get("origin"),
        "destination": truck.get("destination"),
        "pickup_date": shipment.get("pickup_date"),
        "history": [{"status": h.get("status"), "at": h.get("at")} for h in shipment.get("history", [])],
        "last_location": {"latitude": last["latitude"], "longitude": last["longitude"], "recorded_at": last["recorded_at"]}
        if last and shipment.get("status") in ("confirmed", "in_transit") else None,
    }
