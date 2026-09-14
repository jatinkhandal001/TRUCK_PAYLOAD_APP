from datetime import datetime, timezone

from app.config.database import notifications_collection


def notify_user(user_id: str | None, title: str, message: str, notification_type: str, related_entity_id: str | None = None):
    if not user_id:
        return
    now = datetime.now(timezone.utc)
    notifications_collection.insert_one({
        "user_id": str(user_id),
        "title": title,
        "message": message,
        "notification_type": notification_type,
        "related_entity_id": related_entity_id,
        "is_read": False,
        "read": False,
        "created_at": now,
    })


def serialize(notification: dict) -> dict:
    is_read = notification.get("is_read", notification.get("read", False))
    return {
        "id": str(notification["_id"]),
        "notification_id": str(notification["_id"]),
        "user_id": notification.get("user_id"),
        "title": notification.get("title", "Notification"),
        "message": notification.get("message", ""),
        "notification_type": notification.get("notification_type", "system"),
        "related_entity_id": notification.get("related_entity_id"),
        "is_read": is_read,
        "read": is_read,
        "created_at": notification.get("created_at"),
    }


def list_for_user(user_id: str, limit: int = 50):
    return [serialize(item) for item in notifications_collection.find({"user_id": str(user_id)}).sort("created_at", -1).limit(limit)]


def unread_count(user_id: str) -> int:
    return notifications_collection.count_documents({"user_id": str(user_id), "$or": [{"is_read": False}, {"read": False}]})
