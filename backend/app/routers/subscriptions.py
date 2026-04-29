from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
from datetime import datetime, timedelta
from app.core.database import get_db
from app.core.deps import get_current_user
from app.core.config import settings
from app.models.subscription import Subscription
from app.models.company import Company
import httpx
import hashlib
import hmac
import json

router = APIRouter()

# ── PRECIOS ───────────────────────────────────────────────────────────────────
# Comisión Wompi: 2.65% + $700 + IVA 19% sobre la comisión
# Fórmula para trasladar comisión al cliente:
# precio_cliente = (neto + 700 * 1.19) / (1 - 0.0265 * 1.19)

def calc_price_for_client(net_amount: float) -> float:
    """Calcula cuánto debe pagar el cliente para que Nubifact reciba net_amount neto."""
    wompi_fixed = 700 * 1.19        # $833 fijo con IVA
    wompi_pct = 0.0265 * 1.19      # 3.1535% con IVA
    gross = (net_amount + wompi_fixed) / (1 - wompi_pct)
    return round(gross)

PLANS = {
    "monthly": {
        "label": "Mensual",
        "net": settings.PRICE_MONTHLY_NET,
        "charged": calc_price_for_client(settings.PRICE_MONTHLY_NET),
        "days": 30,
    },
    "annual": {
        "label": "Anual",
        "net": settings.PRICE_ANNUAL_NET,
        "charged": calc_price_for_client(settings.PRICE_ANNUAL_NET),
        "days": 365,
    }
}


# ── HELPERS ───────────────────────────────────────────────────────────────────

def get_subscription_status(company: Company) -> dict:
    """Retorna el estado actual de suscripción de una empresa."""
    now = datetime.utcnow()

    # Trial activo
    if company.subscription_status == "trial":
        if company.trial_ends_at and now < company.trial_ends_at:
            days_left = (company.trial_ends_at - now).days
            return {
                "status": "trial",
                "active": True,
                "days_left": days_left,
                "message": f"Período de prueba: {days_left} días restantes",
                "trial_ends_at": company.trial_ends_at.isoformat(),
            }
        else:
            return {
                "status": "expired",
                "active": False,
                "days_left": 0,
                "message": "Tu período de prueba ha terminado. Activa tu suscripción para continuar.",
            }

    # Suscripción activa
    if company.subscription_status == "active":
        return {
            "status": "active",
            "active": True,
            "days_left": None,
            "message": "Suscripción activa",
        }

    # Vencida
    return {
        "status": "expired",
        "active": False,
        "days_left": 0,
        "message": "Tu suscripción ha vencido. Renuévala para seguir usando Nubifact.",
    }


async def create_wompi_link(amount_cents: int, reference: str, description: str) -> dict:
    """Crea un link de pago en Wompi con las credenciales de Nubifact."""
    
    # Wompi sandbox usa api-sandbox.wompi.co, producción usa production.wompi.co
    base_url = "https://sandbox.wompi.co/v1"
    
    async with httpx.AsyncClient() as client:
        res = await client.post(
            f"{base_url}/payment_links",
            headers={
                "Authorization": f"Bearer {settings.NUBIFACT_WOMPI_PRIVATE_KEY}",
                "Content-Type": "application/json"
            },
            json={
                "name": description,
                "description": description,
                "single_use": True,
                "collect_shipping": False,
                "currency": "COP",
                "amount_in_cents": amount_cents,
                "redirect_url": "http://localhost:5173/dashboard/subscription",
                "customer_data": {
                    "requires_name": True,
                    "requires_email": True,
                    "requires_phone_number": False,
                },
            }
        )
        
        print("WOMPI STATUS:", res.status_code)
        print("WOMPI RESPONSE:", res.text)
        
        link_data = res.json()

        if res.status_code not in [200, 201]:
            raise HTTPException(
                status_code=400,
                detail=link_data.get("error", {}).get("reason", "Error al crear link de pago Wompi")
            )

        return link_data.get("data", {})

# ── SCHEMAS ───────────────────────────────────────────────────────────────────

from app.schemas.subscription import CreateSubscriptionSchema


# ── ENDPOINTS ─────────────────────────────────────────────────────────────────

@router.get("/status")
def get_subscription_status_endpoint(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    if not company:
        raise HTTPException(status_code=404, detail="Empresa no encontrada")

    status = get_subscription_status(company)

    # Última suscripción
    last_sub = db.query(Subscription).filter(
        Subscription.company_id == company.id,
        Subscription.status == "paid"
    ).order_by(Subscription.paid_at.desc()).first()

    return {
        **status,
        "company_name": company.name,
        "plans": PLANS,
        "last_payment": {
            "plan": last_sub.plan,
            "amount": last_sub.amount_charged,
            "paid_at": last_sub.paid_at.isoformat(),
            "expires_at": last_sub.expires_at.isoformat() if last_sub.expires_at else None,
        } if last_sub else None
    }


@router.get("/plans")
def get_plans(current_user: dict = Depends(get_current_user)):
    return {
        "monthly": {
            **PLANS["monthly"],
            "description": "Acceso completo a Nubifact por 1 mes",
            "features": [
                "Facturación electrónica DIAN ilimitada",
                "Notas crédito",
                "Gestión de clientes y productos",
                "Módulo de pagos y cobros",
                "Soporte técnico",
            ]
        },
        "annual": {
            **PLANS["annual"],
            "description": "Acceso completo a Nubifact por 12 meses — 2 meses gratis",
            "savings": PLANS["monthly"]["charged"] * 12 - PLANS["annual"]["charged"],
            "features": [
                "Todo lo del plan mensual",
                "2 meses gratis",
                "Prioridad en soporte",
            ]
        }
    }


@router.post("/create-link")
async def create_subscription_link(
    data: CreateSubscriptionSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if data.plan not in PLANS:
        raise HTTPException(status_code=400, detail="Plan inválido. Usa 'monthly' o 'annual'")

    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    plan = PLANS[data.plan]

    # Crear referencia única
    reference = f"SUB-{company.id}-{data.plan.upper()}-{int(datetime.utcnow().timestamp())}"
    amount_cents = int(plan["charged"]) * 100

    # Crear registro pendiente
    sub = Subscription(
        company_id=company.id,
        plan=data.plan,
        amount_cop=plan["net"],
        amount_charged=plan["charged"],
        status="pending",
        reference=reference,
    )
    db.add(sub)
    db.commit()
    db.refresh(sub)

    try:
        description = f"Nubifact {plan['label']} — {company.name}"
        link_data = await create_wompi_link(amount_cents, reference, description)

        sub.wompi_link_id = link_data.get("id")
        db.commit()

        return {
            "reference": reference,
            "subscription_id": sub.id,
            "amount_charged": plan["charged"],
            "amount_net": plan["net"],
            "plan": data.plan,
            "wompi_url": f"https://checkout.wompi.co/l/{link_data.get('id')}",
            "link_id": link_data.get("id"),
        }

    except HTTPException:
        raise
    except Exception as e:
        sub.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/webhook")
async def subscription_webhook(request: Request, db: Session = Depends(get_db)):
    """Webhook de Wompi para confirmar pagos de suscripción."""
    body = await request.body()
    payload = json.loads(body)

    # Verificar firma
    signature_header = request.headers.get("x-event-checksum", "")
    events_key = settings.NUBIFACT_WOMPI_EVENTS_KEY
    expected = hmac.new(
        events_key.encode(),
        body,
        hashlib.sha256
    ).hexdigest()

    if signature_header and signature_header != expected:
        raise HTTPException(status_code=401, detail="Firma inválida")

    event = payload.get("event")
    data = payload.get("data", {})
    transaction = data.get("transaction", {})

    if event != "transaction.updated":
        return {"message": "Evento ignorado"}

    tx_status = transaction.get("status")
    reference = transaction.get("reference", "")
    tx_id = transaction.get("id", "")

    if not reference.startswith("SUB-"):
        return {"message": "No es una suscripción"}

    sub = db.query(Subscription).filter(Subscription.reference == reference).first()
    if not sub:
        return {"message": "Suscripción no encontrada"}

    if tx_status == "APPROVED":
        sub.status = "paid"
        sub.wompi_transaction_id = tx_id
        sub.paid_at = datetime.utcnow()
        sub.expires_at = datetime.utcnow() + timedelta(days=PLANS[sub.plan]["days"])

        # Activar empresa
        company = db.query(Company).filter(Company.id == sub.company_id).first()
        if company:
            company.subscription_status = "active"

        db.commit()

    elif tx_status in ["DECLINED", "VOIDED", "ERROR"]:
        sub.status = "failed"
        sub.wompi_transaction_id = tx_id
        db.commit()

    return {"message": "OK"}


@router.get("/history")
def get_subscription_history(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    subs = db.query(Subscription).filter(
        Subscription.company_id == current_user["company_id"]
    ).order_by(Subscription.created_at.desc()).all()

    return [
        {
            "id": s.id,
            "plan": s.plan,
            "amount_cop": s.amount_cop,
            "amount_charged": s.amount_charged,
            "status": s.status,
            "reference": s.reference,
            "paid_at": s.paid_at.isoformat() if s.paid_at else None,
            "expires_at": s.expires_at.isoformat() if s.expires_at else None,
            "created_at": s.created_at.isoformat(),
        }
        for s in subs
    ]