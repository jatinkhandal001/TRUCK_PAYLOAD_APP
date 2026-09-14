from typing import Optional

from fastapi import APIRouter, Depends

from app.models.operations_model import LocationUpdate
from app.models.shipment_model import ShipmentStatus
from app.services import auth_service, operations_service, shipment_service

router = APIRouter(tags=["Operations"])
manager = Depends(auth_service.require_roles("admin", "dispatcher", "truck_owner"))
tracking_user = Depends(auth_service.require_roles("admin", "dispatcher", "truck_owner", "driver"))


@router.patch("/shipments/{shipment_id}/status")
def update_shipment_status(shipment_id: str, status: ShipmentStatus, user=manager):
    return shipment_service.update_status(shipment_id, status, user)


@router.post("/trucks/{truck_id}/locations")
def add_location(truck_id: str, payload: LocationUpdate, user=tracking_user):
    return operations_service.add_location(truck_id, payload, user)


@router.get("/trucks/{truck_id}/locations")
def get_location_history(truck_id: str, limit: int = 50, user=Depends(auth_service.current_user)):
    return operations_service.location_history(truck_id, min(limit, 200))


@router.get("/notifications")
def get_notifications(limit: int = 50, user=Depends(auth_service.current_user)):
    return operations_service.notifications(user, min(limit, 200))


@router.get("/notifications/unread-count")
def get_unread_notification_count(user=Depends(auth_service.current_user)):
    return operations_service.unread_notification_count(user)


@router.patch("/notifications/{notification_id}/read")
def read_notification(notification_id: str, user=Depends(auth_service.current_user)):
    return operations_service.mark_notification_read(notification_id, user)


@router.patch("/notifications/read-all")
def read_all_notifications(user=Depends(auth_service.current_user)):
    return operations_service.mark_all_notifications_read(user)


@router.get("/analytics/summary")
def analytics(user=Depends(auth_service.current_user)):
    return operations_service.analytics_summary(user)