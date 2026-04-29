from app.services.factus import get_factus_token
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import hash_password, verify_password
from app.models.user import User
from app.models.company import Company
from app.models.payment_gateway import PaymentGateway
from app.core.config import settings
import httpx
import os
import uuid

router = APIRouter()


from app.schemas.profile import (
    UpdateUserSchema,
    UpdatePasswordSchema,
    UpdateCompanySchema,
    CreateRangeSchema,
    UpdateCurrentSchema,
    PaymentGatewaySchema
)


# ── FACTUS TOKEN ──────────────────────────────────────────────────────────────

# ── USUARIO ───────────────────────────────────────────────────────────────────

@router.get("/me")
def get_profile(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    if not user or not company:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    return {
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role,
            "created_at": str(user.created_at)
        },
        "company": {
            "id": company.id,
            "name": company.name,
            "tax_id": company.tax_id,
            "email": company.email,
            "phone": company.phone or "",
            "address": company.address or "",
            "city": company.city or "",
            "plan": company.plan,
            "logo_url": company.logo_url or None,
            "created_at": str(company.created_at)
        }
    }


@router.put("/me/user")
def update_user(
    data: UpdateUserSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    if data.name:
        user.name = data.name
    if data.email:
        existing = db.query(User).filter(
            User.email == data.email,
            User.id != user.id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="El email ya está en uso")
        user.email = data.email
    db.commit()
    db.refresh(user)
    return {"message": "Usuario actualizado correctamente", "name": user.name, "email": user.email}


@router.put("/me/password")
def update_password(
    data: UpdatePasswordSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="La contraseña actual es incorrecta")
    user.password_hash = hash_password(data.new_password)
    db.commit()
    return {"message": "Contraseña actualizada correctamente"}


# ── EMPRESA ───────────────────────────────────────────────────────────────────

@router.put("/me/company")
def update_company(
    data: UpdateCompanySchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(company, key, value)
    db.commit()
    db.refresh(company)
    return {"message": "Empresa actualizada correctamente"}


# ── RANGOS FACTUS ─────────────────────────────────────────────────────────────

@router.get("/ranges")
async def get_ranges(current_user: dict = Depends(get_current_user)):
    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as client:
            res = await client.get(
                f"{settings.FACTUS_BASE_URL}/v1/numbering-ranges",
                headers={"Authorization": f"Bearer {token}"}
            )
            return res.json()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/ranges")
async def create_range(
    data: CreateRangeSchema,
    current_user: dict = Depends(get_current_user)
):
    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{settings.FACTUS_BASE_URL}/v1/numbering-ranges",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                },
                json=data.model_dump()
            )
            return res.json()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/ranges/{range_id}")
async def delete_range(
    range_id: int,
    current_user: dict = Depends(get_current_user)
):
    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as client:
            res = await client.delete(
                f"{settings.FACTUS_BASE_URL}/v1/numbering-ranges/{range_id}",
                headers={"Authorization": f"Bearer {token}"}
            )
            return res.json()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/ranges/{range_id}/current")
async def update_range_current(
    range_id: int,
    data: UpdateCurrentSchema,
    current_user: dict = Depends(get_current_user)
):
    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as client:
            res = await client.patch(
                f"{settings.FACTUS_BASE_URL}/v1/numbering-ranges/{range_id}/current",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                },
                json=data.model_dump()
            )
            return res.json()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ── PASARELAS DE PAGO ─────────────────────────────────────────────────────────

@router.get("/gateways")
def get_gateways(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    gateways = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == current_user["company_id"]
    ).all()

    result = []
    for gw in gateways:
        result.append({
            "id": gw.id,
            "gateway": gw.gateway,
            "is_enabled": gw.is_enabled,
            "is_test": gw.is_test,
            "has_public_key": bool(gw.public_key),
            "has_private_key": bool(gw.private_key),
            "has_events_key": bool(gw.events_key),
            "has_integrity_key": bool(gw.integrity_key),
            "created_at": str(gw.created_at),
            "updated_at": str(gw.updated_at)
        })

    return result


@router.get("/gateways/{gateway}")
def get_gateway(
    gateway: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    gw = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == current_user["company_id"],
        PaymentGateway.gateway == gateway
    ).first()

    if not gw:
        return {
            "gateway": gateway,
            "is_enabled": False,
            "is_test": True,
            "has_public_key": False,
            "has_private_key": False,
            "has_events_key": False,
            "has_integrity_key": False,
        }

    return {
        "id": gw.id,
        "gateway": gw.gateway,
        "is_enabled": gw.is_enabled,
        "is_test": gw.is_test,
        "has_public_key": bool(gw.public_key),
        "has_private_key": bool(gw.private_key),
        "has_events_key": bool(gw.events_key),
        "has_integrity_key": bool(gw.integrity_key),
        "created_at": str(gw.created_at),
        "updated_at": str(gw.updated_at)
    }


@router.put("/gateways/{gateway}")
def update_gateway(
    gateway: str,
    data: PaymentGatewaySchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    gw = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == current_user["company_id"],
        PaymentGateway.gateway == gateway
    ).first()

    if not gw:
        gw = PaymentGateway(
            company_id=current_user["company_id"],
            gateway=gateway,
        )
        db.add(gw)

    for key, value in data.model_dump(exclude_unset=True).items():
        if value is not None:
            setattr(gw, key, value)

    db.commit()
    db.refresh(gw)

    return {
        "message": f"Pasarela {gateway} actualizada correctamente",
        "gateway": gw.gateway,
        "is_enabled": gw.is_enabled,
        "is_test": gw.is_test,
        "has_public_key": bool(gw.public_key),
        "has_private_key": bool(gw.private_key),
        "has_events_key": bool(gw.events_key),
        "has_integrity_key": bool(gw.integrity_key),
    }


@router.delete("/gateways/{gateway}")
def delete_gateway(
    gateway: str,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    gw = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == current_user["company_id"],
        PaymentGateway.gateway == gateway
    ).first()

    if not gw:
        raise HTTPException(status_code=404, detail="Pasarela no encontrada")

    db.delete(gw)
    db.commit()

    return {"message": f"Pasarela {gateway} eliminada correctamente"}


# ── LOGO DE EMPRESA ───────────────────────────────────────────────────────────

@router.post("/me/logo")
async def upload_logo(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    allowed_types = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"]
    if file.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Solo se permiten imágenes JPG, PNG, WEBP o SVG")

    contents = await file.read()
    if len(contents) > 2 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="El logo no puede superar 2MB")

    upload_dir = "uploads/logos"
    os.makedirs(upload_dir, exist_ok=True)

    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    if company.logo_url:
        old_path = company.logo_url.lstrip("/")
        if os.path.exists(old_path):
            os.remove(old_path)

    ext = file.filename.rsplit(".", 1)[-1].lower()
    filename = f"{current_user['company_id']}_{uuid.uuid4().hex}.{ext}"
    file_path = os.path.join(upload_dir, filename)

    with open(file_path, "wb") as f:
        f.write(contents)

    logo_url = f"/{file_path}"
    company.logo_url = logo_url
    db.commit()

    return {"logo_url": logo_url, "message": "Logo actualizado correctamente"}


@router.delete("/me/logo")
def delete_logo(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    if company.logo_url:
        old_path = company.logo_url.lstrip("/")
        if os.path.exists(old_path):
            os.remove(old_path)
        company.logo_url = None
        db.commit()

    return {"message": "Logo eliminado correctamente"}