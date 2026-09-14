from fastapi import APIRouter, Depends

from app.models.shipment_model import ShipmentCreate, ShipmentResponse, ShipmentStatus
from app.services import auth_service, shipment_service

router = APIRouter(prefix="/bookings", tags=["Bookings"])
booking_user = Depends(auth_service.require_roles("admin", "dispatcher", "company_member", "customer"))
owner_or_manager = Depends(auth_service.require_roles("admin", "dispatcher", "truck_owner"))


@router.post("", response_model=ShipmentResponse, status_code=201)
def create_booking(payload: ShipmentCreate, user=booking_user):
    return shipment_service.create_shipment(payload, user)


@router.get("", response_model=list[ShipmentResponse])
def list_bookings(user=Depends(auth_service.current_user)):
    return shipment_service.get_all_shipments(user=user)


@router.get("/{booking_id}", response_model=ShipmentResponse)
def get_booking(booking_id: str, user=Depends(auth_service.current_user)):
    return shipment_service.get_shipment_by_id(booking_id)


@router.patch("/{booking_id}", response_model=ShipmentResponse)
def update_booking(booking_id: str, status: ShipmentStatus, user=owner_or_manager):
    return shipment_service.update_status(booking_id, status, user)


@router.post("/{booking_id}/cancel", response_model=ShipmentResponse)
def cancel_booking(booking_id: str, user=booking_user):
    return shipment_service.cancel_shipment(booking_id, user)