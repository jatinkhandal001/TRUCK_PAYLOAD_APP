from datetime import datetime
from pydantic import BaseModel, Field


class LocationUpdate(BaseModel):
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    speed_kph: float = Field(default=0, ge=0)
    note: str = ""


class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    severity: str
    read: bool
    created_at: datetime