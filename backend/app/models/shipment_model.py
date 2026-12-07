from pydantic import BaseModel, Field
from enum import Enum
from datetime import date, datetime
from typing import Optional


class ShipmentStatus(str, Enum):
    pending = "pending"
    confirmed = "confirmed"
    in_transit = "in_transit"
    delivered = "delivered"
    completed = "completed"
    rejected = "rejected"
    cancelled = "cancelled"


class BookingType(str, Enum):
    full = "full"
    partial = "partial"


class ShipmentCreate(BaseModel):
    truck_id: str
    company: str = Field(..., min_length=1)
    weight_kg: Optional[float] = Field(default=None, gt=0)
    requested_capacity: Optional[float] = Field(default=None, gt=0)
    booking_type: BookingType = BookingType.partial
    customer_id: Optional[str] = None
    cargo_description: Optional[str] = Field(default=None, max_length=300)
    pickup_date: Optional[date] = None


class ShipmentResponse(BaseModel):
    id: str
    truck_id: str
    company: str
    weight_kg: float
    booking_type: BookingType = BookingType.partial
    customer_id: Optional[str] = None
    history: list[dict] = []
    reason: Optional[str] = None
    cargo_description: Optional[str] = None
    pickup_date: Optional[str] = None
    created_at: Optional[datetime] = None
    fee: float
    status: ShipmentStatus
    origin: str
    destination: str
    truck_number: str

    class Config:
        json_schema_extra = {
            "example": {
                "id": "652f1e2b8f1b2c3d4e5f679a",
                "truck_id": "652f1e2b8f1b2c3d4e5f6789",
                "company": "XYZ Traders",
                "weight_kg": 1500,
                "fee": 18750,
                "status": "confirmed",
                "origin": "Jaipur",
                "destination": "Delhi",
                "truck_number": "RJ14AB1234"
            }
        }
