from fastapi import APIRouter, Depends, Query

from app.config.database import expenses_collection, maintenance_collection
from app.models.extras_model import ExpenseCreate, MaintenanceCreate, ReviewCreate
from app.services import auth_service, extras_service

router = APIRouter(tags=["Extras"])
admin = Depends(auth_service.require_roles("admin"))
member = Depends(auth_service.require_roles("company_member"))
anyone = Depends(auth_service.current_user)


@router.get("/trucks/{truck_id}/maintenance")
def list_maintenance(truck_id: str, _=admin):
    return extras_service.list_maintenance(truck_id)


@router.post("/trucks/{truck_id}/maintenance", status_code=201)
def add_maintenance(truck_id: str, payload: MaintenanceCreate, user=admin):
    return extras_service.add_maintenance(truck_id, payload, user)


@router.delete("/maintenance/{record_id}")
def delete_maintenance(record_id: str, _=admin):
    return extras_service.delete_record(maintenance_collection, record_id)


@router.get("/trucks/{truck_id}/expenses")
def expense_report(truck_id: str, _=admin):
    return extras_service.expense_report(truck_id)


@router.post("/trucks/{truck_id}/expenses", status_code=201)
def add_expense(truck_id: str, payload: ExpenseCreate, user=admin):
    return extras_service.add_expense(truck_id, payload, user)


@router.delete("/expenses/{record_id}")
def delete_expense(record_id: str, _=admin):
    return extras_service.delete_record(expenses_collection, record_id)


@router.post("/shipments/{shipment_id}/review", status_code=201)
def add_review(shipment_id: str, payload: ReviewCreate, user=member):
    return extras_service.add_review(shipment_id, payload, user)


@router.get("/reviews/mine")
def my_reviewed(user=member):
    return extras_service.reviewed_shipment_ids(user)


@router.get("/trucks/{truck_id}/reviews")
def truck_reviews(truck_id: str, _=anyone):
    return extras_service.truck_reviews(truck_id)


@router.get("/favorites")
def favorites(user=anyone):
    return extras_service.list_favorites(user)


@router.post("/favorites/{truck_id}")
def toggle_favorite(truck_id: str, user=anyone):
    return extras_service.toggle_favorite(truck_id, user)


@router.get("/admin/audit-logs")
def audit_logs(limit: int = Query(default=100, ge=1, le=500), _=admin):
    return extras_service.list_audit(limit)


@router.delete("/notifications/{notification_id}")
def delete_notification(notification_id: str, user=anyone):
    return extras_service.delete_notification(notification_id, user)


@router.delete("/notifications")
def clear_notifications(user=anyone):
    return extras_service.clear_notifications(user)


@router.get("/public/track/{shipment_id}")
def public_tracking(shipment_id: str):
    return extras_service.public_tracking(shipment_id)
