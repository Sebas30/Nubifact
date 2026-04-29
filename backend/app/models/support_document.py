from sqlalchemy import Column, Integer, String, Float, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class SupportDocument(Base):
    __tablename__ = "support_documents"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)
    reference_code = Column(String(200), nullable=True)
    numbering_range_id = Column(Integer, default=0)
    payment_method_code = Column(String(10), default="10")
    observation = Column(Text, nullable=True)
    subtotal = Column(Float, default=0)
    tax_amount = Column(Float, default=0)
    discount_amount = Column(Float, default=0)
    total = Column(Float, default=0)
    status = Column(String(20), default="draft")
    factus_id = Column(Integer, nullable=True)
    factus_number = Column(String(100), nullable=True)
    cuds = Column(String(500), nullable=True)
    qr_link = Column(Text, nullable=True)
    public_url = Column(Text, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    company = relationship("Company", backref="support_documents")
    client = relationship("Client", backref="support_documents")
    items = relationship("SupportDocumentItem", backref="support_document", cascade="all, delete-orphan")


class SupportDocumentItem(Base):
    __tablename__ = "support_document_items"

    id = Column(Integer, primary_key=True, index=True)
    support_document_id = Column(Integer, ForeignKey("support_documents.id"), nullable=False)
    code_reference = Column(String(100), default="")
    name = Column(String(300), nullable=False)
    quantity = Column(Float, default=1)
    price = Column(Float, default=0)
    discount = Column(Float, default=0)
    discount_rate = Column(Float, default=0)
    tax_rate = Column(Float, default=0)
    unit_measure_id = Column(Integer, default=70)
    standard_code_id = Column(Integer, default=1)
    is_excluded = Column(Integer, default=0)
    tribute_id = Column(Integer, default=1)
    total = Column(Float, default=0)