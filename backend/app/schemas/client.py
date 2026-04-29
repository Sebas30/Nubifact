from pydantic import BaseModel
from typing import Optional

class ClientSchema(BaseModel):
    name: str
    tax_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    contact_name: Optional[str] = None

class ClientResponse(BaseModel):
    id: int
    name: str
    tax_id: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    address: Optional[str]
    city: Optional[str]
    contact_name: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True
