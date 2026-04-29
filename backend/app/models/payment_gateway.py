from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base


class PaymentGateway(Base):
    __tablename__ = "payment_gateways"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    gateway = Column(String(50), nullable=False)  # wompi, bold, etc.
    is_enabled = Column(Boolean, default=False)
    is_test = Column(Boolean, default=True)

    # Credenciales genéricas — cada pasarela usa las que necesita
    public_key = Column(String(300), nullable=True)
    private_key = Column(String(300), nullable=True)
    events_key = Column(String(300), nullable=True)
    integrity_key = Column(String(300), nullable=True)

    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    company = relationship("Company", backref="payment_gateways")