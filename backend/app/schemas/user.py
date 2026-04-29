from pydantic import BaseModel
from typing import Optional

class CreateUserSchema(BaseModel):
    name: str
    email: str
    password: str
    role: str = "vendedor"

class UpdateUserSchema(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None

class ChangePasswordSchema(BaseModel):
    new_password: str
