from sqlalchemy import Column, Integer, String, Boolean, DateTime
from sqlalchemy.sql import func
from app.core.database import Base

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(200), nullable=False)
    tax_id = Column(String(20), unique=True, nullable=False)
    email = Column(String(200), unique=True, nullable=False)
    phone = Column(String(20), nullable=True)
    address = Column(String(300), nullable=True)
    city = Column(String(100), nullable=True)
    logo_url = Column(String(500), nullable=True)
    plan = Column(String(20), default="basic")
    is_active = Column(Boolean, default=True)
    trial_ends_at = Column(DateTime, nullable=True)
    subscription_status = Column(String(20), default="trial")
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())