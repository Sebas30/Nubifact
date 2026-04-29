from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)

    reference_code = Column(String(100), unique=True, nullable=False)
    numbering_range_id = Column(Integer, nullable=False)
    document = Column(String(10), default="01")
    operation_type = Column(String(10), default="10")
    observation = Column(Text, nullable=True)
    payment_method_code = Column(String(10), default="10")

    subtotal = Column(Float, default=0)
    tax_amount = Column(Float, default=0)
    discount_amount = Column(Float, default=0)
    total = Column(Float, default=0)

    status = Column(String(20), default="draft")
    payment_status = Column(String(20), default="pending")
    wompi_link_id = Column(String(100), nullable=True)
    cufe = Column(String(500), nullable=True)
    factus_number = Column(String(50), nullable=True)
    factus_bill_id = Column(Integer, nullable=True)
    qr_link = Column(String(500), nullable=True)
    public_url = Column(String(500), nullable=True)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    company = relationship("Company", backref="invoices")
    client = relationship("Client", backref="invoices")
    items = relationship("InvoiceItem", back_populates="invoice", cascade="all, delete-orphan")


class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)

    code_reference = Column(String(100), nullable=True)
    name = Column(String(300), nullable=False)
    quantity = Column(Float, default=1)
    price = Column(Float, default=0)
    discount = Column(Float, default=0)
    discount_rate = Column(Float, default=0)
    tax_rate = Column(Float, default=19.0)
    unit_measure_id = Column(Integer, default=70)
    standard_code_id = Column(Integer, default=1)
    is_excluded = Column(Integer, default=0)
    tribute_id = Column(Integer, default=1)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    total = Column(Float, default=0)

    invoice = relationship("Invoice", back_populates="items")