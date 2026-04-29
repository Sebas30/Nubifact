from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class AdjustmentNoteItemSchema(BaseModel):
    code_reference: str = ""
    name: str
    quantity: float
    price: float
    discount: float = 0
    discount_rate: float = 0
    tax_rate: str = "0.00"
    unit_measure_id: int = 70
    standard_code_id: int = 1
    is_excluded: int = 0
    tribute_id: int = 1
    note: Optional[str] = ""
    withholding_taxes: List = []

class CreateAdjustmentNoteSchema(BaseModel):
    support_document_id: int
    numbering_range_id: Optional[int] = None
    correction_concept_code: int = 2
    observation: Optional[str] = ""
    payment_method_code: str = "10"
    items: List[AdjustmentNoteItemSchema]

class AdjustmentNoteItemResponse(BaseModel):
    id: int
    code_reference: Optional[str] = ""
    name: str
    note: Optional[str] = ""
    quantity: float
    price: float
    discount: float = 0
    discount_rate: float = 0
    tax_rate: float = 0
    unit_measure_id: int = 70
    standard_code_id: int = 1
    is_excluded: int = 0
    tribute_id: int = 1
    withholding_taxes: List = []
    total: float

    class Config:
        from_attributes = True

class ClientInfo(BaseModel):
    id: int
    name: str
    tax_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None

    class Config:
        from_attributes = True

class CompanyInfo(BaseModel):
    name: str
    tax_id: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    logo_url: Optional[str] = None

    class Config:
        from_attributes = True

class SupportDocumentInfo(BaseModel):
    id: int
    reference_code: str
    factus_number: Optional[str] = None
    factus_id: Optional[int] = None
    total: float

    class Config:
        from_attributes = True

class AdjustmentNoteResponse(BaseModel):
    id: int
    reference_code: str
    support_document_id: int
    client_id: Optional[int] = None
    client: Optional[ClientInfo] = None
    company: Optional[CompanyInfo] = None
    support_document: Optional[SupportDocumentInfo] = None
    status: str
    correction_concept_code: Optional[int] = None
    numbering_range_id: Optional[int] = None
    payment_method_code: Optional[str] = "10"
    subtotal: float
    tax_amount: float
    discount_amount: Optional[float] = 0
    total: float
    observation: Optional[str] = None
    factus_bill_id: Optional[int] = None
    factus_number: Optional[str] = None
    cufe: Optional[str] = None
    qr_link: Optional[str] = None
    public_url: Optional[str] = None
    created_at: datetime
    items: List[AdjustmentNoteItemResponse] = []

    class Config:
        from_attributes = True
