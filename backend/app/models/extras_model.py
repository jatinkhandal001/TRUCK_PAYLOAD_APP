from datetime import date
from enum import Enum
from typing import Optional

from pydantic import BaseModel, Field


class MaintenanceCreate(BaseModel):
    description: str = Field(..., min_length=2, max_length=300)
    cost: float = Field(default=0, ge=0)
    service_date: date
    next_service_date: Optional[date] = None


class ExpenseCategory(str, Enum):
    fuel = "fuel"
    toll = "toll"
    driver = "driver"
    repair = "repair"
    other = "other"


class ExpenseCreate(BaseModel):
    category: ExpenseCategory = ExpenseCategory.other
    amount: float = Field(..., gt=0)
    note: Optional[str] = Field(default=None, max_length=200)
    expense_date: date


class ReviewCreate(BaseModel):
    rating: int = Field(..., ge=1, le=5)
    comment: Optional[str] = Field(default=None, max_length=500)
