from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class CreatePaymentSchema(BaseModel):
    invoice_id: int
    amount: float
    payment_method: str = "cash"
    reference: Optional[str] = None
    notes: Optional[str] = None

class PaymentResponse(BaseModel):
    id: int
    invoice_id: int
    company_id: int
    amount: float
    payment_method: str
    reference: Optional[str] = None
    notes: Optional[str] = None
    gateway_ref: Optional[str] = None
    source: str
    created_at: datetime

    class Config:
        from_attributes = True
