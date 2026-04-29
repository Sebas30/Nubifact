from pydantic import BaseModel
from typing import Optional

class AdminLoginSchema(BaseModel):
    email: str
    password: str

class CreateCompanySchema(BaseModel):
    company_name: str
    tax_id: str
    email: str
    password: str
    user_name: str
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    subscription_status: str = "trial"
    trial_days: int = 30

class UpdateSubscriptionSchema(BaseModel):
    subscription_status: str
    days: Optional[int] = None
