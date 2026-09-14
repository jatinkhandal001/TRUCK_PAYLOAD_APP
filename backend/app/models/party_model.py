from pydantic import BaseModel, Field


class DriverCreate(BaseModel):
    name: str = Field(..., min_length=2)
    phone: str = Field(..., min_length=7)
    license_number: str = Field(..., min_length=3)
    status: str = "available"


class CustomerCreate(BaseModel):
    name: str = Field(..., min_length=2)
    email: str = Field(..., min_length=5)
    phone: str = Field(..., min_length=7)
    address: str = ""