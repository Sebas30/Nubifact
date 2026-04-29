from pydantic import BaseModel

class RegisterSchema(BaseModel):
    company_name: str
    tax_id: str
    email: str
    password: str
    user_name: str
    phone: str = None
    address: str = None
    city: str = None

class LoginSchema(BaseModel):
    email: str
    password: str
