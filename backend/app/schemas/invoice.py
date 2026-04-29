from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime

class WithholdingTaxSchema(BaseModel):
    code: str
    withholding_tax_rate: str

class InvoiceItemSchema(BaseModel):
    code_reference: str
    name: str
    quantity: float
    price: float
    discount: float = 0
    discount_rate: float = 0
    tax_rate: str = "19.00"
    unit_measure_id: int = 70
    standard_code_id: int = 1
    is_excluded: int = 0
    tribute_id: int = 1
    withholding_taxes: List[WithholdingTaxSchema] = []
    product_id: Optional[int] = None

class CustomerSchema(BaseModel):
    identification: str
    dv: Optional[str] = None
    company: Optional[str] = ""
    trade_name: Optional[str] = ""
    names: str
    address: Optional[str] = ""
    email: Optional[str] = ""
    phone: Optional[str] = ""
    legal_organization_id: str = "2"
    tribute_id: str = "21"
    identification_document_id: str = "3"
    municipality_id: str = "980"

class CreateInvoiceSchema(BaseModel):
    client_id: int
    numbering_range_id: int
    document: str = "01"
    observation: Optional[str] = ""
    payment_method_code: str = "10"
    customer: CustomerSchema
    items: List[InvoiceItemSchema]

    @validator('numbering_range_id')
    def validate_range(cls, v):
        if not v or v <= 0:
            raise ValueError('Selecciona un rango de numeración válido')
        return v

    @validator('client_id')
    def validate_client(cls, v):
        if not v or v <= 0:
            raise ValueError('Selecciona un cliente válido')
        return v

class ClientInfo(BaseModel):
    id: int
    name: str
    tax_id: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    address: Optional[str]
    city: Optional[str]
    contact_name: Optional[str]

    class Config:
        from_attributes = True

class CompanyInfo(BaseModel):
    name: str
    tax_id: Optional[str]
    email: Optional[str]
    phone: Optional[str]
    address: Optional[str]
    city: Optional[str]

    class Config:
        from_attributes = True

class InvoiceItemResponse(BaseModel):
    id: int
    name: str
    quantity: float
    price: float
    discount_rate: float
    tax_rate: float
    total: float

    class Config:
        from_attributes = True

class InvoiceResponse(BaseModel):
    id: int
    reference_code: str
    client_id: Optional[int]
    client: Optional[ClientInfo] = None
    company: Optional[CompanyInfo] = None
    status: str
    payment_method_code: Optional[str] = "10"
    numbering_range_id: Optional[int] = None
    factus_bill_id: Optional[int] = None
    subtotal: float
    tax_amount: float
    discount_amount: Optional[float] = 0
    total: float
    observation: Optional[str] = None
    cufe: Optional[str]
    factus_number: Optional[str]
    qr_link: Optional[str]
    public_url: Optional[str]
    created_at: datetime
    items: List[InvoiceItemResponse] = []

    class Config:
        from_attributes = True
