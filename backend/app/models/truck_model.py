from datetime import date
from pydantic import BaseModel, Field
from typing import Optional
from enum import Enum


class TruckStatus(str, Enum):
    active = "active"
    inactive = "inactive"
    maintenance = "maintenance"
    on_route = "on_route"


class TruckCreate(BaseModel):
    truck_number: str = Field(..., min_length=1)
    truck_type: str
    capacity: float = Field(..., gt=0)
    # current_payload is intentionally NOT settable on create — a new truck
    # always starts empty. Payload only changes when shipments are booked
    # against it (see shipment_service.py), so two companies sharing space
    # can never silently overwrite each other's numbers.
    status: TruckStatus = TruckStatus.active
    driver_id: str
    origin: str
    destination: str
    rate_per_kg: float = Field(..., gt=0)
    company: str
    departure_date: Optional[date] = None
    insurance_expiry: Optional[date] = None
    permit_expiry: Optional[date] = None


class TruckUpdate(BaseModel):
    truck_number: Optional[str] = None
    truck_type: Optional[str] = None
    capacity: Optional[float] = Field(default=None, gt=0)
    status: Optional[TruckStatus] = None
    driver_id: Optional[str] = None
    origin: Optional[str] = None
    destination: Optional[str] = None
    rate_per_kg: Optional[float] = Field(default=None, gt=0)
    company: Optional[str] = None
    departure_date: Optional[date] = None
    insurance_expiry: Optional[date] = None
    permit_expiry: Optional[date] = None


class TruckResponse(BaseModel):
    id: str
    truck_number: str
    truck_type: str
    capacity: float
    current_payload: float
    available_capacity: float
    status: TruckStatus
    driver_id: str
    origin: str
    destination: str
    rate_per_kg: float
    company: str
    owner_id: Optional[str] = None
    departure_date: Optional[str] = None
    insurance_expiry: Optional[str] = None
    permit_expiry: Optional[str] = None

    class Config:
        json_schema_extra = {
            "example": {
                "id": "652f1e2b8f1b2c3d4e5f6789",
                "truck_number": "RJ14AB1234",
                "truck_type": "Container",
                "capacity": 5000,
                "current_payload": 2500,
                "available_capacity": 2500,
                "status": "active",
                "driver_id": "DRIVER001",
                "origin": "Jaipur",
                "destination": "Delhi",
                "rate_per_kg": 12.5,
                "company": "ABC Logistics"
            }
        }
