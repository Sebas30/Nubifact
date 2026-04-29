from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ProductCreate(BaseModel):
    name: str
    code: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    price: float = 0
    cost: float = 0
    tax_rate: float = 19.0
    stock: float = 0
    stock_min: float = 0
    unit: str = "Unidad"
    is_service: bool = False

class ProductUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    cost: Optional[float] = None
    tax_rate: Optional[float] = None
    stock: Optional[float] = None
    stock_min: Optional[float] = None
    unit: Optional[str] = None
    is_service: Optional[bool] = None
    is_active: Optional[bool] = None

class ProductResponse(BaseModel):
    id: int
    name: str
    code: Optional[str]
    description: Optional[str]
    category: Optional[str]
    price: float
    cost: float
    tax_rate: float
    stock: float
    stock_min: float
    unit: str
    is_service: bool
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True
