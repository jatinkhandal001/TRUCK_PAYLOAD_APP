from typing import Optional
from fastapi import APIRouter, Depends, Query, status

from app.models.shipment_model import ShipmentCreate, ShipmentResponse
from app.services import auth_service, shipment_service
from app.services.audit_service import log_audit_event

router = APIRouter(prefix="/shipments", tags=["Shipments"])
booking_user = Depends(auth_service.require_roles("admin", "company_member"))
manager = Depends(auth_service.require_roles("admin"))


@router.post("", response_model=ShipmentResponse, status_code=status.HTTP_201_CREATED)
def create_shipment(shipment: ShipmentCreate, user=booking_user):
    return shipment_service.create_shipment(shipment, user)


@router.get("", response_model=list[ShipmentResponse])
def get_all_shipments(
    truck_id: Optional[str] = Query(default=None, max_length=100),
    company: Optional[str] = Query(default=None, max_length=100),
    user=Depends(auth_service.current_user),
):
    return shipment_service.get_all_shipments(truck_id=truck_id, company=company, user=user)


@router.get("/{shipment_id}", response_model=ShipmentResponse)
def get_shipment(shipment_id: str, user=Depends(auth_service.current_user)):
    return shipment_service.get_shipment_by_id(shipment_id, user)


@router.delete("/{shipment_id}", response_model=ShipmentResponse)
def cancel_shipment(shipment_id: str, user=booking_user):
    result = shipment_service.cancel_shipment(shipment_id, user)
    log_audit_event(str(user["_id"]), "booking.cancelled", "shipment", shipment_id, {}, {"status": "cancelled"})
    return result


@router.post("/{shipment_id}/accept", response_model=ShipmentResponse)
def accept_booking(shipment_id: str, user=manager):
    result = shipment_service.decide_booking(shipment_id, True, user)
    log_audit_event(str(user["_id"]), "booking.accepted", "shipment", shipment_id, {"status": "pending"}, {"status": "confirmed"})
    return result


@router.post("/{shipment_id}/reject", response_model=ShipmentResponse)
def reject_booking(shipment_id: str, reason: Optional[str] = Query(default=None, max_length=300), user=manager):
    result = shipment_service.decide_booking(shipment_id, False, user, reason)
    log_audit_event(str(user["_id"]), "booking.rejected", "shipment", shipment_id, {"status": "pending"}, {"status": "rejected", "reason": reason})
    return result
