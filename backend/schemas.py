
from pydantic import BaseModel, Field
from decimal import Decimal
from typing import Literal


class DeliveryCreate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=100)
    delivery_address: str = Field(min_length=1)
    status: str = Field(default="pending", max_length=30)


class DeliveryUpdate(BaseModel):
    customer_name: str = Field(min_length=1, max_length=100)
    delivery_address: str = Field(min_length=1)
    status: str = Field(max_length=30)


class StaffCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=1, max_length=150)
    phone: str | None = None
    role: str = Field(default="delivery", max_length=30)
    is_available: bool = True


class StaffUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=1, max_length=150)
    phone: str | None = None
    role: str = Field(max_length=30)
    is_available: bool


class CustomerCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = None


class CustomerUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: str = Field(min_length=1, max_length=150)
    phone: str | None = Field(default=None, max_length=20)
    address: str | None = None


class QuotationCreate(BaseModel):
    customer_id: int = Field(gt=0)
    pickup_address: str = Field(min_length=1)
    delivery_address: str = Field(min_length=1)
    item_description: str = Field(min_length=1)


class QuotationUpdate(BaseModel):
    pickup_address: str = Field(min_length=1)
    delivery_address: str = Field(min_length=1)
    item_description: str = Field(min_length=1)
    estimated_price: Decimal | None = Field(
        default=None,
        ge=0,
        max_digits=10,
        decimal_places=2
    )
    status: str = Field(
        default="pending",
        pattern="^(pending|accepted|rejected)$"
    )


class DeliveryAssignmentCreate(BaseModel):
    delivery_id: int = Field(gt=0)
    staff_id: int = Field(gt=0)


class DeliveryAssignmentUpdate(BaseModel):
    staff_id: int = Field(gt=0)


class DeliveryStatusUpdate(BaseModel):
    status: Literal[
        "pending",
        "assigned",
        "in_transit",
        "delivered",
        "failed"
    ]



class PaymentCreate(BaseModel):
    delivery_id: int = Field(gt=0)
    amount: Decimal = Field(
        gt=0,
        max_digits=10,
        decimal_places=2
    )
    payment_method: Literal["cash", "card"]


class PaymentUpdate(BaseModel):
    status: Literal["pending", "paid"]
