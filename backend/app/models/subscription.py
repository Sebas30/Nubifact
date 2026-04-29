from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
from app.core.database import Base

class Subscription(Base):
    __tablename__ = "subscriptions"

    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    plan = Column(String(20), default="monthly")
    amount_cop = Column(Float, nullable=False)
    amount_charged = Column(Float, nullable=False)
    status = Column(String(20), default="pending")
    wompi_link_id = Column(String(200), nullable=True)
    wompi_transaction_id = Column(String(200), nullable=True)
    reference = Column(String(200), unique=True, nullable=False)
    paid_at = Column(DateTime, nullable=True)
    expires_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())

    company = relationship("Company", backref="subscriptions")