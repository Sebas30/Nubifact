from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, JSON
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base


class AdjustmentNote(Base):
    __tablename__ = "adjustment_notes"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    support_document_id = Column(Integer, ForeignKey("support_documents.id"), nullable=False)
    client_id = Column(Integer, ForeignKey("clients.id"), nullable=False)

    reference_code = Column(String(100), unique=True, nullable=False)
    numbering_range_id = Column(Integer, nullable=False)
    correction_concept_code = Column(Integer, default=2)
    observation = Column(Text, nullable=True)
    payment_method_code = Column(String(10), default="10")

    subtotal = Column(Float, default=0)
    tax_amount = Column(Float, default=0)
    discount_amount = Column(Float, default=0)
    total = Column(Float, default=0)

    status = Column(String(20), default="draft")
    factus_bill_id = Column(Integer, nullable=True)
    factus_number = Column(String(50), nullable=True)
    cufe = Column(String(500), nullable=True)
    qr_link = Column(String(500), nullable=True)
    public_url = Column(String(500), nullable=True)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    company = relationship("Company")
    support_document = relationship("SupportDocument")
    client = relationship("Client")
    items = relationship("AdjustmentNoteItem", back_populates="adjustment_note", cascade="all, delete-orphan")


class AdjustmentNoteItem(Base):
    __tablename__ = "adjustment_note_items"

    id = Column(Integer, primary_key=True, index=True)
    adjustment_note_id = Column(Integer, ForeignKey("adjustment_notes.id"), nullable=False)

    code_reference = Column(String(100), nullable=True)
    name = Column(String(300), nullable=False)
    quantity = Column(Float, default=1)
    price = Column(Float, default=0)
    discount = Column(Float, default=0)
    discount_rate = Column(Float, default=0)
    tax_rate = Column(Float, default=0.0)
    unit_measure_id = Column(Integer, default=70)
    standard_code_id = Column(Integer, default=1)
    is_excluded = Column(Integer, default=0)
    tribute_id = Column(Integer, default=1)
    note = Column(String(500), nullable=True)
    withholding_taxes = Column(JSON, nullable=True)
    total = Column(Float, default=0)

    adjustment_note = relationship("AdjustmentNote", back_populates="items")
