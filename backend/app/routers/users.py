from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.security import hash_password, verify_password
from app.models.user import User

router = APIRouter()

ROLES = ["admin", "contador", "vendedor"]

# ── SCHEMAS ───────────────────────────────────────────────────────────────────

from app.schemas.user import CreateUserSchema, UpdateUserSchema, ChangePasswordSchema

# ── HELPERS ───────────────────────────────────────────────────────────────────

def require_admin(current_user: dict):
    if current_user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Solo el administrador puede gestionar usuarios")

# ── ENDPOINTS ─────────────────────────────────────────────────────────────────

@router.get("/")
def get_users(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    users = db.query(User).filter(
        User.company_id == current_user["company_id"]
    ).order_by(User.created_at.asc()).all()

    return [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "is_active": u.is_active,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]


@router.post("/")
def create_user(
    data: CreateUserSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    require_admin(current_user)

    if data.role not in ROLES:
        raise HTTPException(status_code=400, detail=f"Rol inválido. Usa: {', '.join(ROLES)}")

    existing = db.query(User).filter(User.email == data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="El email ya está registrado")

    user = User(
        company_id=current_user["company_id"],
        name=data.name,
        email=data.email,
        password_hash=hash_password(data.password),
        role=data.role,
        is_active=True
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat(),
    }


@router.put("/{user_id}")
def update_user(
    user_id: int,
    data: UpdateUserSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    require_admin(current_user)

    user = db.query(User).filter(
        User.id == user_id,
        User.company_id == current_user["company_id"]
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    # No permitir modificar el propio usuario admin
    if user.id == current_user["user_id"]:
        raise HTTPException(status_code=400, detail="No puedes modificar tu propio usuario desde aquí")

    if data.role and data.role not in ROLES:
        raise HTTPException(status_code=400, detail=f"Rol inválido. Usa: {', '.join(ROLES)}")

    if data.name is not None:
        user.name = data.name
    if data.role is not None:
        user.role = data.role
    if data.is_active is not None:
        user.is_active = data.is_active

    db.commit()
    db.refresh(user)

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "role": user.role,
        "is_active": user.is_active,
        "created_at": user.created_at.isoformat(),
    }


@router.put("/{user_id}/password")
def change_user_password(
    user_id: int,
    data: ChangePasswordSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    require_admin(current_user)

    user = db.query(User).filter(
        User.id == user_id,
        User.company_id == current_user["company_id"]
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if len(data.new_password) < 6:
        raise HTTPException(status_code=400, detail="La contraseña debe tener al menos 6 caracteres")

    user.password_hash = hash_password(data.new_password)
    db.commit()
    return {"message": "Contraseña actualizada correctamente"}


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    require_admin(current_user)

    user = db.query(User).filter(
        User.id == user_id,
        User.company_id == current_user["company_id"]
    ).first()
    if not user:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")

    if user.id == current_user["user_id"]:
        raise HTTPException(status_code=400, detail="No puedes eliminar tu propio usuario")

    if user.role == "admin":
        admins = db.query(User).filter(
            User.company_id == current_user["company_id"],
            User.role == "admin",
            User.is_active == True
        ).count()
        if admins <= 1:
            raise HTTPException(status_code=400, detail="Debe haber al menos un administrador activo")

    db.delete(user)
    db.commit()
    return {"message": "Usuario eliminado correctamente"}