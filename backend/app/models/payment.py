from sqlalchemy import Column, Integer, String, Numeric, Text, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base


class Payment(Base):
    __tablename__ = "payments"

    id = Column(Integer, primary_key=True, index=True)
    invoice_id = Column(Integer, ForeignKey("invoices.id"), nullable=False)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    amount = Column(Numeric(15, 2), nullable=False)
    payment_method = Column(String(50), default="cash")
    reference = Column(String(200), nullable=True)
    notes = Column(Text, nullable=True)
    gateway_ref = Column(String(200), nullable=True)
    gateway_transaction_id = Column(String(200), nullable=True)
    source = Column(String(20), default="manual")
    created_at = Column(DateTime, server_default=func.now())

    invoice = relationship("Invoice", backref="payments")
    company = relationship("Company", backref="payments")