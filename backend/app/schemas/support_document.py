from pydantic import BaseModel
from typing import Optional, List

class SupportDocumentItemSchema(BaseModel):
    code_reference: str = ""
    name: str
    quantity: float = 1
    price: float = 0
    discount: float = 0
    discount_rate: float = 0
    tax_rate: str = "0.00"
    unit_measure_id: int = 70
    standard_code_id: int = 1
    is_excluded: int = 1
    tribute_id: int = 1
    withholding_taxes: List = []

class CreateSupportDocumentSchema(BaseModel):
    client_id: int
    numbering_range_id: Optional[int] = None
    payment_method_code: str = "10"
    observation: Optional[str] = ""
    items: List[SupportDocumentItemSchema]

class UpdateSupportDocumentSchema(BaseModel):
    client_id: int
    numbering_range_id: Optional[int] = None
    payment_method_code: str = "10"
    observation: Optional[str] = ""
    items: List[SupportDocumentItemSchema]
