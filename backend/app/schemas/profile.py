from pydantic import BaseModel
from typing import Optional

class UpdateUserSchema(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None

class UpdatePasswordSchema(BaseModel):
    current_password: str
    new_password: str

class UpdateCompanySchema(BaseModel):
    name: Optional[str] = None
    tax_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None

class CreateRangeSchema(BaseModel):
    document: str
    prefix: str
    resolution_number: str
    current: int

class UpdateCurrentSchema(BaseModel):
    current: int

class PaymentGatewaySchema(BaseModel):
    public_key: Optional[str] = None
    private_key: Optional[str] = None
    events_key: Optional[str] = None
    integrity_key: Optional[str] = None
    is_enabled: Optional[bool] = None
    is_test: Optional[bool] = None
