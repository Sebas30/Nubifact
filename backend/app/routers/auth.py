from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from datetime import datetime, timedelta
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token
from app.models.company import Company
from app.models.user import User

router = APIRouter()

from app.schemas.auth import RegisterSchema, LoginSchema

@router.post("/register")
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    if db.query(Company).filter(Company.tax_id == data.tax_id).first():
        raise HTTPException(status_code=400, detail="Tax ID already registered")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    company = Company(
        name=data.company_name,
        tax_id=data.tax_id,
        email=data.email,
        phone=data.phone,
        address=data.address,
        city=data.city,
        trial_ends_at=datetime.utcnow() + timedelta(days=30),
        subscription_status="trial"
    )
    db.add(company)
    db.commit()
    db.refresh(company)

    user = User(
        company_id=company.id,
        name=data.user_name,
        email=data.email,
        password_hash=hash_password(data.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({
        "sub": str(user.id),
        "company_id": company.id,
        "role": user.role
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "company": company.name,
        "user": user.name
    }

@router.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")

    company = db.query(Company).filter(Company.id == user.company_id).first()
    if not company:
        raise HTTPException(status_code=401, detail="Empresa no encontrada")

    if not company.is_active:
        raise HTTPException(status_code=403, detail="Tu cuenta ha sido desactivada. Contacta a soporte en soporte@nubifact.com")

    token = create_access_token({
        "sub": str(user.id),
        "company_id": user.company_id,
        "role": user.role
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "company_id": user.company_id,
        "user": user.name,
        "email": user.email,
        "role": user.role
    }