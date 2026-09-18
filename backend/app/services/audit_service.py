from datetime import datetime, timezone

from app.config.database import audit_logs_collection


def log_audit_event(
    actor_id: str,
    action: str,
    target_type: str,
    target_id: str,
    before: dict,
    after: dict,
):
    audit_logs_collection.insert_one({
        "actor_id": actor_id,
        "action": action,
        "target_type": target_type,
        "target_id": target_id,
        "before": before,
        "after": after,
        "created_at": datetime.now(timezone.utc),
    })