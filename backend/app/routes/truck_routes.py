from typing import Optional
from fastapi import APIRouter, Depends, Query, status

from app.models.truck_model import TruckCreate, TruckUpdate, TruckResponse
from app.services import auth_service, truck_service

router = APIRouter(prefix="/trucks", tags=["Trucks"])
manager = Depends(auth_service.require_roles("admin"))


@router.post("", response_model=TruckResponse, status_code=status.HTTP_201_CREATED)
def create_truck(truck: TruckCreate, user=manager):
    return truck_service.create_truck(truck, user)


@router.get("", response_model=list[TruckResponse])
def get_all_trucks(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None, max_length=100),
    origin: Optional[str] = Query(default=None, max_length=100),
    destination: Optional[str] = Query(default=None, max_length=100),
    truck_type: Optional[str] = Query(default=None, max_length=100),
    user=Depends(auth_service.current_user),
    max_rate_per_kg: Optional[float] = None,
    min_available_capacity: Optional[float] = None,
):
    return truck_service.get_all_trucks(
        status_filter=status_filter,
        search=search,
        origin=origin,
        destination=destination,
        truck_type=truck_type,
        owner_id=None,
        driver_id=str(user["_id"]) if user.get("role") == "driver" else None,
        max_rate_per_kg=max_rate_per_kg,
        min_available_capacity=min_available_capacity,
    )


@router.get("/{truck_id}", response_model=TruckResponse)
def get_truck(truck_id: str, user=Depends(auth_service.current_user)):
    return truck_service.get_truck_by_id(truck_id, user)


@router.patch("/{truck_id}", response_model=TruckResponse)
@router.put("/{truck_id}", response_model=TruckResponse)
def update_truck(truck_id: str, truck_update: TruckUpdate, user=manager):
    return truck_service.update_truck(truck_id, truck_update, user)


@router.delete("/{truck_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_truck(truck_id: str, user=manager):
    truck_service.delete_truck(truck_id, user)
