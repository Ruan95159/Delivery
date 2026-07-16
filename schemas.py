from pydantic import BaseModel, EmailStr, Field, field_validator
from typing import Optional, List
from datetime import datetime
from decimal import Decimal

# --- User Schemas ---
class UserBase(BaseModel):
    email: EmailStr
    name: str = Field(..., min_length=1, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)

class UserCreate(UserBase):
    password: str = Field(..., min_length=4)
    role: str = Field(..., description="Role must be 'consumer', 'merchant', 'rider', or 'admin'")

    @field_validator("role")
    @classmethod
    def validate_role(cls, value: str) -> str:
        allowed_roles = {"consumer", "merchant", "rider", "admin"}
        if value not in allowed_roles:
            raise ValueError("role must be 'consumer', 'merchant', 'rider', or 'admin'")
        return value

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(UserBase):
    id: str
    role: str
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    email: Optional[str] = None
    role: Optional[str] = None


# --- Shop Schemas ---
class ShopBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    description: Optional[str] = None
    address: str = Field(..., min_length=1, max_length=255)

class ShopCreate(ShopBase):
    pass

class ShopResponse(ShopBase):
    id: str
    owner_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Menu Item Schemas ---
class MenuItemBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    price: Decimal = Field(..., gt=0)
    description: Optional[str] = None
    is_available: bool = True

class MenuItemCreate(MenuItemBase):
    pass

class MenuItemResponse(MenuItemBase):
    id: str
    shop_id: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Order Item Schemas ---
class OrderItemCreate(BaseModel):
    menu_item_id: str
    quantity: int = Field(..., ge=1)

class OrderItemResponse(BaseModel):
    id: str
    menu_item_id: str
    quantity: int
    unit_price: Decimal

    class Config:
        from_attributes = True


# --- Order Schemas ---
class OrderCreate(BaseModel):
    shop_id: str
    delivery_address: str = Field(..., min_length=1, max_length=255)
    items: List[OrderItemCreate] = Field(..., min_length=1)
    notes: Optional[str] = None

class OrderResponse(BaseModel):
    id: str
    consumer_id: str
    shop_id: str
    rider_id: Optional[str] = None
    status: str
    delivery_address: str
    total_price: Decimal
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemResponse]

    class Config:
        from_attributes = True

class OrderStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        allowed_statuses = {"preparing", "ready_for_pickup", "delivering", "delivered", "cancelled"}
        if value not in allowed_statuses:
            raise ValueError(f"status must be one of {allowed_statuses}")
        return value

class OrderResolve(BaseModel):
    status: str
    notes: Optional[str] = None

    @field_validator("status")
    @classmethod
    def validate_status(cls, value: str) -> str:
        allowed_statuses = {"cancelled", "delivered", "created", "preparing", "ready_for_pickup", "delivering"}
        if value not in allowed_statuses:
            raise ValueError(f"status must be one of {allowed_statuses}")
        return value
