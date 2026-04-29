from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timedelta
from app.core.database import get_db
from app.core.security import verify_password, hash_password, create_access_token
from app.core.config import settings
from app.models.admin_user import AdminUser
from app.models.company import Company
from app.models.user import User
from app.models.subscription import Subscription
from jose import jwt

router = APIRouter()
security = HTTPBearer()

# ── AUTH ──────────────────────────────────────────────────────────────────────

def get_current_admin(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> AdminUser:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        if payload.get("role") != "nubifact_admin":
            raise HTTPException(status_code=403, detail="No autorizado")
        admin_id = int(payload.get("sub"))
    except Exception:
        raise HTTPException(status_code=401, detail="Token inválido")

    admin = db.query(AdminUser).filter(AdminUser.id == admin_id).first()
    if not admin or not admin.is_active:
        raise HTTPException(status_code=401, detail="Administrador no encontrado")
    return admin


# ── SCHEMAS ───────────────────────────────────────────────────────────────────

from app.schemas.admin import AdminLoginSchema, CreateCompanySchema, UpdateSubscriptionSchema


# ── HELPERS ───────────────────────────────────────────────────────────────────

def company_summary(company: Company, db: Session) -> dict:
    users_count = db.query(User).filter(User.company_id == company.id).count()
    last_sub = db.query(Subscription).filter(
        Subscription.company_id == company.id,
        Subscription.status == "paid"
    ).order_by(Subscription.paid_at.desc()).first()

    total_paid = db.query(Subscription).filter(
        Subscription.company_id == company.id,
        Subscription.status == "paid"
    ).all()
    total_revenue = sum(s.amount_cop for s in total_paid)

    now = datetime.utcnow()
    if company.subscription_status == "trial":
        if company.trial_ends_at and now < company.trial_ends_at:
            days_left = (company.trial_ends_at - now).days
            sub_label = f"Trial — {days_left} días"
        else:
            sub_label = "Trial vencido"
    elif company.subscription_status == "active":
        sub_label = "Activa"
    else:
        sub_label = "Vencida"

    return {
        "id": company.id,
        "name": company.name,
        "tax_id": company.tax_id,
        "email": company.email,
        "phone": company.phone,
        "city": company.city,
        "is_active": company.is_active,
        "subscription_status": company.subscription_status,
        "subscription_label": sub_label,
        "trial_ends_at": company.trial_ends_at.isoformat() if company.trial_ends_at else None,
        "users_count": users_count,
        "total_revenue": total_revenue,
        "last_payment": {
            "plan": last_sub.plan,
            "amount": last_sub.amount_charged,
            "paid_at": last_sub.paid_at.isoformat(),
            "expires_at": last_sub.expires_at.isoformat() if last_sub.expires_at else None,
        } if last_sub else None,
        "created_at": company.created_at.isoformat(),
    }


# ── ENDPOINTS ─────────────────────────────────────────────────────────────────

@router.post("/login")
def admin_login(data: AdminLoginSchema, db: Session = Depends(get_db)):
    admin = db.query(AdminUser).filter(AdminUser.email == data.email).first()
    if not admin or not verify_password(data.password, admin.password_hash):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")
    if not admin.is_active:
        raise HTTPException(status_code=403, detail="Cuenta desactivada")

    token = create_access_token({
        "sub": str(admin.id),
        "role": "nubifact_admin",
        "name": admin.name
    })
    return {
        "access_token": token,
        "token_type": "bearer",
        "name": admin.name,
        "email": admin.email
    }


@router.get("/stats")
def get_admin_stats(
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    now = datetime.utcnow()
    total_companies = db.query(Company).count()
    active_companies = db.query(Company).filter(Company.subscription_status == "active").count()
    trial_companies = db.query(Company).filter(
        Company.subscription_status == "trial",
        Company.trial_ends_at > now
    ).count()
    expired_companies = db.query(Company).filter(
        Company.subscription_status.in_(["expired", "trial"])
    ).filter(
        (Company.trial_ends_at < now) | (Company.subscription_status == "expired")
    ).count()

    all_paid = db.query(Subscription).filter(Subscription.status == "paid").all()
    total_revenue = sum(s.amount_cop for s in all_paid)
    monthly_revenue = sum(
        s.amount_cop for s in all_paid
        if s.paid_at and s.paid_at >= datetime.utcnow() - timedelta(days=30)
    )

    # Últimas 6 empresas registradas
    recent = db.query(Company).order_by(Company.created_at.desc()).limit(6).all()

    return {
        "total_companies": total_companies,
        "active_companies": active_companies,
        "trial_companies": trial_companies,
        "expired_companies": expired_companies,
        "total_revenue": total_revenue,
        "monthly_revenue": monthly_revenue,
        "total_subscriptions": len(all_paid),
        "recent_companies": [company_summary(c, db) for c in recent],
    }


@router.get("/companies")
def get_companies(
    search: Optional[str] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    query = db.query(Company)
    if search:
        query = query.filter(
            (Company.name.ilike(f"%{search}%")) |
            (Company.tax_id.ilike(f"%{search}%")) |
            (Company.email.ilike(f"%{search}%"))
        )
    if status_filter and status_filter != "all":
        query = query.filter(Company.subscription_status == status_filter)

    companies = query.order_by(Company.created_at.desc()).all()
    return [company_summary(c, db) for c in companies]


@router.get("/companies/{company_id}")
def get_company_detail(
    company_id: int,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    subs = db.query(Subscription).filter(
        Subscription.company_id == company_id
    ).order_by(Subscription.created_at.desc()).all()

    users = db.query(User).filter(User.company_id == company_id).all()

    summary = company_summary(company, db)
    summary["subscriptions"] = [
        {
            "id": s.id,
            "plan": s.plan,
            "amount_charged": s.amount_charged,
            "amount_cop": s.amount_cop,
            "status": s.status,
            "reference": s.reference,
            "paid_at": s.paid_at.isoformat() if s.paid_at else None,
            "expires_at": s.expires_at.isoformat() if s.expires_at else None,
            "created_at": s.created_at.isoformat(),
        }
        for s in subs
    ]
    summary["users"] = [
        {
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at.isoformat(),
        }
        for u in users
    ]
    return summary


@router.post("/companies")
def create_company(
    data: CreateCompanySchema,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    if db.query(Company).filter(Company.tax_id == data.tax_id).first():
        raise HTTPException(status_code=400, detail="NIT ya registrado")
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email ya registrado")

    trial_ends = datetime.utcnow() + timedelta(days=data.trial_days)

    company = Company(
        name=data.company_name,
        tax_id=data.tax_id,
        email=data.email,
        phone=data.phone,
        address=data.address,
        city=data.city,
        trial_ends_at=trial_ends if data.subscription_status == "trial" else None,
        subscription_status=data.subscription_status,
        is_active=True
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

    return {"message": "Empresa creada correctamente", "company_id": company.id}


@router.put("/companies/{company_id}/subscription")
def update_subscription(
    company_id: int,
    data: UpdateSubscriptionSchema,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    company.subscription_status = data.subscription_status

    if data.subscription_status == "trial" and data.days:
        company.trial_ends_at = datetime.utcnow() + timedelta(days=data.days)
    elif data.subscription_status == "active" and data.days:
        sub = Subscription(
            company_id=company.id,
            plan="monthly" if data.days <= 31 else "annual",
            amount_cop=0,
            amount_charged=0,
            status="paid",
            reference=f"MANUAL-{company.id}-{int(datetime.utcnow().timestamp())}",
            paid_at=datetime.utcnow(),
            expires_at=datetime.utcnow() + timedelta(days=data.days)
        )
        db.add(sub)

    db.commit()
    return {"message": "Suscripción actualizada correctamente"}


@router.put("/companies/{company_id}/toggle")
def toggle_company(
    company_id: int,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    company.is_active = not company.is_active
    db.commit()
    return {
        "message": f"Empresa {'activada' if company.is_active else 'desactivada'}",
        "is_active": company.is_active
    }


@router.delete("/companies/{company_id}")
def delete_company(
    company_id: int,
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    company = db.query(Company).filter(Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    db.delete(company)
    db.commit()
    return {"message": "Empresa eliminada"}

@router.get("/stats/chart")
def get_chart_stats(
    db: Session = Depends(get_db),
    admin: AdminUser = Depends(get_current_admin)
):
    """Datos para gráficas del dashboard admin."""
    from datetime import datetime, timedelta
    
    now = datetime.utcnow()
    
    # Últimos 6 meses — empresas registradas y suscripciones pagadas
    months_data = []
    for i in range(5, -1, -1):
        month_start = (now.replace(day=1) - timedelta(days=i * 30)).replace(day=1, hour=0, minute=0, second=0)
        month_end = (month_start + timedelta(days=32)).replace(day=1)
        
        companies_count = db.query(Company).filter(
            Company.created_at >= month_start,
            Company.created_at < month_end
        ).count()
        
        subs = db.query(Subscription).filter(
            Subscription.status == "paid",
            Subscription.paid_at >= month_start,
            Subscription.paid_at < month_end
        ).all()
        
        revenue = sum(s.amount_cop for s in subs)
        
        months_data.append({
            "mes": month_start.strftime("%b"),
            "empresas": companies_count,
            "ingresos": revenue,
            "suscripciones": len(subs)
        })
    
    return months_data