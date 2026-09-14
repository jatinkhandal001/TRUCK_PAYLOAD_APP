from fastapi import APIRouter, Depends

from app.models.party_model import CustomerCreate, DriverCreate
from app.services import auth_service, party_service

router = APIRouter(tags=["Drivers and Customers"])
manager = Depends(auth_service.require_roles("admin", "dispatcher"))


@router.post("/drivers", dependencies=[manager], status_code=201)
def create_driver(payload: DriverCreate):
    return party_service.create_driver(payload)


@router.get("/drivers")
def list_drivers(user=Depends(auth_service.current_user)):
    return party_service.list_drivers()


@router.post("/customers", dependencies=[manager], status_code=201)
def create_customer(payload: CustomerCreate):
    return party_service.create_customer(payload)


@router.get("/customers")
def list_customers(user=Depends(auth_service.current_user)):
    return party_service.list_customers()