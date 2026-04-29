from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.payment import Payment
from app.models.invoice import Invoice
from app.models.payment_gateway import PaymentGateway
import hashlib
import urllib.parse
import httpx

router = APIRouter()


from app.schemas.payment import CreatePaymentSchema, PaymentResponse


def update_invoice_payment_status(invoice: Invoice, db: Session):
    total_paid = db.query(func.sum(Payment.amount)).filter(
        Payment.invoice_id == invoice.id
    ).scalar() or 0

    total_paid = float(total_paid)
    total = float(invoice.total)

    if total_paid <= 0:
        invoice.payment_status = "pending"
    elif total_paid >= total:
        invoice.payment_status = "paid"
    else:
        invoice.payment_status = "partial"

    db.commit()
    return invoice


def get_wompi_gateway(company_id: int, db: Session) -> PaymentGateway:
    """Obtiene la configuración de Wompi de la empresa. Lanza error si no está configurada."""
    gw = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == company_id,
        PaymentGateway.gateway == "wompi"
    ).first()

    if not gw:
        raise HTTPException(
            status_code=400,
            detail="La pasarela Wompi no está configurada. Ve a Perfil → Pasarelas de pago para configurarla."
        )
    if not gw.is_enabled:
        raise HTTPException(
            status_code=400,
            detail="La pasarela Wompi está deshabilitada. Actívala desde Perfil → Pasarelas de pago."
        )
    if not gw.private_key:
        raise HTTPException(
            status_code=400,
            detail="La llave privada de Wompi no está configurada."
        )

    return gw


# ── LISTAR PAGOS DE UNA FACTURA ───────────────────────────────────────────────

@router.get("/invoice/{invoice_id}", response_model=List[PaymentResponse])
def get_invoice_payments(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")

    return db.query(Payment).filter(
        Payment.invoice_id == invoice_id
    ).order_by(Payment.created_at.desc()).all()


# ── RESUMEN DE PAGOS DE UNA FACTURA ──────────────────────────────────────────

@router.get("/invoice/{invoice_id}/summary")
def get_invoice_payment_summary(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")

    total_paid = db.query(func.sum(Payment.amount)).filter(
        Payment.invoice_id == invoice_id
    ).scalar() or 0

    total_paid = float(total_paid)
    total = float(invoice.total)
    pending = max(0, total - total_paid)

    return {
        "invoice_id": invoice_id,
        "total": total,
        "total_paid": total_paid,
        "pending": pending,
        "payment_status": invoice.payment_status
    }


# ── REGISTRAR PAGO MANUAL ─────────────────────────────────────────────────────

@router.post("/", response_model=PaymentResponse)
def create_payment(
    data: CreatePaymentSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == data.invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")
    if invoice.status != "validated":
        raise HTTPException(status_code=400, detail="Solo se pueden registrar pagos en facturas validadas")

    total_paid = db.query(func.sum(Payment.amount)).filter(
        Payment.invoice_id == data.invoice_id
    ).scalar() or 0
    total_paid = float(total_paid)

    if total_paid >= float(invoice.total):
        raise HTTPException(status_code=400, detail="Esta factura ya está completamente pagada")

    remaining = float(invoice.total) - total_paid
    if data.amount > remaining:
        raise HTTPException(
            status_code=400,
            detail=f"El monto excede el saldo pendiente de {remaining:,.2f}"
        )

    payment = Payment(
        invoice_id=data.invoice_id,
        company_id=current_user["company_id"],
        amount=data.amount,
        payment_method=data.payment_method,
        reference=data.reference,
        notes=data.notes,
        source="manual"
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)

    update_invoice_payment_status(invoice, db)

    return payment


# ── ELIMINAR PAGO ─────────────────────────────────────────────────────────────

@router.delete("/{payment_id}")
def delete_payment(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Pago no encontrado")

    invoice = db.query(Invoice).filter(
        Invoice.id == payment.invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=403, detail="No autorizado")

    db.delete(payment)
    db.commit()

    update_invoice_payment_status(invoice, db)

    return {"message": "Pago eliminado correctamente"}


# ── DASHBOARD DE PAGOS ────────────────────────────────────────────────────────

@router.get("/stats")
def get_payment_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    company_id = current_user["company_id"]

    invoices = db.query(Invoice).filter(
        Invoice.company_id == company_id,
        Invoice.status == "validated"
    ).all()

    total_invoiced = sum(float(inv.total) for inv in invoices)
    total_paid = 0
    total_pending = 0
    count_paid = 0
    count_pending = 0
    count_partial = 0

    for inv in invoices:
        paid = db.query(func.sum(Payment.amount)).filter(
            Payment.invoice_id == inv.id
        ).scalar() or 0
        paid = float(paid)
        remaining = float(inv.total) - paid

        if inv.payment_status == "paid":
            total_paid += float(inv.total)
            count_paid += 1
        elif inv.payment_status == "partial":
            total_paid += paid
            total_pending += remaining
            count_partial += 1
        else:
            total_pending += float(inv.total)
            count_pending += 1

    return {
        "total_invoiced": total_invoiced,
        "total_paid": total_paid,
        "total_pending": total_pending,
        "count_paid": count_paid,
        "count_pending": count_pending,
        "count_partial": count_partial,
        "total_invoices": len(invoices)
    }


# ── LISTADO DE FACTURAS CON ESTADO DE PAGO ───────────────────────────────────

@router.get("/invoices")
def get_invoices_payment_status(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    company_id = current_user["company_id"]

    invoices = db.query(Invoice).filter(
        Invoice.company_id == company_id,
        Invoice.status == "validated"
    ).order_by(Invoice.created_at.desc()).all()

    result = []
    for inv in invoices:
        total_paid = db.query(func.sum(Payment.amount)).filter(
            Payment.invoice_id == inv.id
        ).scalar() or 0
        total_paid = float(total_paid)
        pending = max(0, float(inv.total) - total_paid)

        result.append({
            "id": inv.id,
            "reference_code": inv.reference_code,
            "factus_number": inv.factus_number,
            "client": {
                "name": inv.client.name if inv.client else "—",
                "email": inv.client.email if inv.client else None,
            },
            "total": float(inv.total),
            "total_paid": total_paid,
            "pending": pending,
            "payment_status": inv.payment_status,
            "created_at": str(inv.created_at)
        })

    return result


# ── WOMPI — VERIFICAR CONFIGURACIÓN ──────────────────────────────────────────

@router.get("/wompi/status")
def get_wompi_status(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    gw = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == current_user["company_id"],
        PaymentGateway.gateway == "wompi"
    ).first()

    if not gw:
        return {"configured": False, "enabled": False, "is_test": True}

    return {
        "configured": bool(gw.private_key),
        "enabled": gw.is_enabled,
        "is_test": gw.is_test,
        "has_public_key": bool(gw.public_key),
        "has_private_key": bool(gw.private_key),
        "has_events_key": bool(gw.events_key),
        "has_integrity_key": bool(gw.integrity_key),
    }


# ── DETALLE DE UN PAGO PARA RECIBO ───────────────────────────────────────────

@router.get("/receipt/{payment_id}")
def get_payment_receipt(
    payment_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from app.models.company import Company
    from app.models.client import Client

    payment = db.query(Payment).filter(Payment.id == payment_id).first()
    if not payment:
        raise HTTPException(status_code=404, detail="Pago no encontrado")

    invoice = db.query(Invoice).filter(
        Invoice.id == payment.invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=403, detail="No autorizado")

    company = db.query(Company).filter(Company.id == payment.company_id).first()
    client = db.query(Client).filter(Client.id == invoice.client_id).first() if invoice else None

    return {
        "payment": {
            "id": payment.id,
            "amount": float(payment.amount),
            "payment_method": payment.payment_method,
            "reference": payment.reference,
            "notes": payment.notes,
            "source": payment.source,
            "gateway_ref": payment.gateway_ref,
            "created_at": str(payment.created_at),
        },
        "invoice": {
            "id": invoice.id,
            "reference_code": invoice.reference_code,
            "factus_number": invoice.factus_number,
            "total": float(invoice.total),
            "created_at": str(invoice.created_at),
        },
        "company": {
            "name": company.name if company else "",
            "tax_id": company.tax_id if company else "",
            "email": company.email if company else "",
            "phone": company.phone if company else "",
            "address": company.address if company else "",
            "city": company.city if company else "",
        },
        "client": {
            "name": client.name if client else "",
            "tax_id": client.tax_id if client else "",
            "email": client.email if client else "",
            "phone": client.phone if client else "",
            "address": client.address if client else "",
            "city": client.city if client else "",
        }
    }

# ── WOMPI — GENERAR LINK DE PAGO ─────────────────────────────────────────────

@router.post("/wompi/link/{invoice_id}")
async def generate_wompi_link(
    invoice_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")
    if invoice.status != "validated":
        raise HTTPException(status_code=400, detail="Solo se pueden generar links para facturas validadas")
    if invoice.payment_status == "paid":
        raise HTTPException(status_code=400, detail="Esta factura ya está pagada")

    # Obtener credenciales de la empresa
    gw = get_wompi_gateway(current_user["company_id"], db)

    total_paid = db.query(func.sum(Payment.amount)).filter(
        Payment.invoice_id == invoice_id
    ).scalar() or 0
    pending = float(invoice.total) - float(total_paid)
    amount_in_cents = int(pending * 100)

    # URL base según modo test o producción
    wompi_base = "https://sandbox.wompi.co" if gw.is_test else "https://production.wompi.co"

    payload = {
        "name": f"Factura {invoice.reference_code}",
        "description": f"Pago factura {invoice.reference_code} - {invoice.client.name if invoice.client else ''}",
        "single_use": True,
        "collect_shipping": False,
        "currency": "COP",
        "amount_in_cents": amount_in_cents,
        "redirect_url": "http://localhost:5173/dashboard/payments",
    }

    try:
        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{wompi_base}/v1/payment_links",
                headers={
                    "Authorization": f"Bearer {gw.private_key}",
                    "Content-Type": "application/json"
                },
                json=payload
            )
            data = res.json()

        if res.status_code not in [200, 201]:
            error_detail = data.get("error", {}).get("reason", "") or str(data)
            raise HTTPException(status_code=500, detail=f"Error Wompi: {error_detail}")

        link_id = data.get("data", {}).get("id")
        if not link_id:
            raise HTTPException(status_code=500, detail=f"Wompi no retornó ID de link. Respuesta: {data}")

        # Guardar el link_id en la factura para identificarla en el webhook
        invoice.wompi_link_id = link_id
        db.commit()

        link = f"https://checkout.wompi.co/l/{link_id}"

        return {
            "link": link,
            "pending": pending,
            "reference": f"NF-{invoice.reference_code}",
            "invoice_reference": invoice.reference_code,
            "client_name": invoice.client.name if invoice.client else ""
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/wompi/webhook")
async def wompi_webhook(request: Request, db: Session = Depends(get_db)):
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Body inválido")

    print("=== WOMPI WEBHOOK ===")
    print(body)

    event = body.get("data", {})
    timestamp = body.get("timestamp", "")
    signature_data = body.get("signature", {})
    received_checksum = signature_data.get("checksum", "")
    properties = signature_data.get("properties", [])

    transaction = event.get("transaction", {})
    reference = transaction.get("reference", "")
    payment_link_id = transaction.get("payment_link_id", "")
    transaction_id = transaction.get("id", "")
    tx_status = transaction.get("status", "")

    # ── SUSCRIPCIONES — buscar por wompi_link_id o referencia SUB- ───────────
    from app.models.subscription import Subscription
    from app.models.company import Company as CompanyModel
    from datetime import timedelta
    from app.core.config import settings as _settings

    sub = None

    # Primero buscar por wompi_link_id (más confiable — Wompi cambia la referencia)
    if payment_link_id:
        sub = db.query(Subscription).filter(
            Subscription.wompi_link_id == payment_link_id
        ).first()

    # Fallback: buscar por referencia SUB-
    if not sub and reference.startswith("SUB-"):
        sub = db.query(Subscription).filter(
            Subscription.reference == reference
        ).first()

    if sub:
        print(f"=== SUSCRIPCIÓN ENCONTRADA: id={sub.id} ref={sub.reference} plan={sub.plan} ===")

        # Validar firma con llave de eventos de Nubifact
        events_key = _settings.NUBIFACT_WOMPI_EVENTS_KEY
        if events_key and received_checksum:
            properties_values = ""
            for prop in properties:
                keys = prop.split(".")
                val = event
                for key in keys:
                    val = val.get(key, "") if isinstance(val, dict) else ""
                properties_values += str(val)

            checksum_string = f"{properties_values}{timestamp}{events_key}"
            expected_checksum = hashlib.sha256(checksum_string.encode()).hexdigest()

            if expected_checksum != received_checksum:
                print("=== FIRMA INVÁLIDA SUSCRIPCIÓN ===")
                raise HTTPException(status_code=401, detail="Firma inválida")
        else:
            print("=== SIN LLAVE DE EVENTOS NUBIFACT, OMITIENDO VALIDACIÓN ===")

        if tx_status == "APPROVED":
            days_map = {"monthly": 30, "annual": 365}
            days = days_map.get(sub.plan, 30)

            sub.status = "paid"
            sub.wompi_transaction_id = transaction_id
            sub.paid_at = datetime.utcnow()
            sub.expires_at = datetime.utcnow() + timedelta(days=days)

            company = db.query(CompanyModel).filter(CompanyModel.id == sub.company_id).first()
            if company:
                company.subscription_status = "active"

            db.commit()
            print(f"=== SUSCRIPCIÓN ACTIVADA: company_id={sub.company_id} plan={sub.plan} expires={sub.expires_at} ===")

        elif tx_status in ["DECLINED", "VOIDED", "ERROR"]:
            sub.status = "failed"
            sub.wompi_transaction_id = transaction_id
            db.commit()
            print(f"=== SUSCRIPCIÓN FALLIDA: ref={reference} status={tx_status} ===")

        else:
            print(f"=== SUSCRIPCIÓN STATUS IGNORADO: {tx_status} ===")

        return {"status": "ok"}

    # ── FACTURAS — flujo existente ────────────────────────────────────────────
    invoice = None
    if payment_link_id:
        invoice = db.query(Invoice).filter(
            Invoice.wompi_link_id == payment_link_id
        ).first()

    if not invoice:
        invoice_reference = reference.replace("NF-", "") if reference.startswith("NF-") else reference
        invoice = db.query(Invoice).filter(
            Invoice.reference_code == invoice_reference
        ).first()

    if not invoice:
        print(f"=== FACTURA NO ENCONTRADA: link_id={payment_link_id}, ref={reference} ===")
        return {"status": "invoice_not_found"}

    gw = db.query(PaymentGateway).filter(
        PaymentGateway.company_id == invoice.company_id,
        PaymentGateway.gateway == "wompi"
    ).first()

    if gw and gw.events_key:
        properties_values = ""
        for prop in properties:
            keys = prop.split(".")
            val = event
            for key in keys:
                val = val.get(key, "") if isinstance(val, dict) else ""
            properties_values += str(val)

        checksum_string = f"{properties_values}{timestamp}{gw.events_key}"
        expected_checksum = hashlib.sha256(checksum_string.encode()).hexdigest()

        if expected_checksum != received_checksum:
            print("=== FIRMA INVALIDA ===")
            raise HTTPException(status_code=401, detail="Firma inválida")
    else:
        print("=== SIN LLAVE DE EVENTOS, OMITIENDO VALIDACIÓN DE FIRMA ===")

    if tx_status != "APPROVED":
        return {"status": "ignored"}

    amount_in_cents = transaction.get("amount_in_cents", 0)

    existing = db.query(Payment).filter(
        Payment.gateway_ref == transaction_id
    ).first()
    if existing:
        return {"status": "already_processed"}

    amount = amount_in_cents / 100

    payment = Payment(
        invoice_id=invoice.id,
        company_id=invoice.company_id,
        amount=amount,
        payment_method="wompi",
        reference=reference,
        gateway_ref=transaction_id,
        gateway_transaction_id=transaction_id,
        source="wompi"
    )
    db.add(payment)
    db.commit()
    db.refresh(payment)

    update_invoice_payment_status(invoice, db)

    print(f"=== PAGO WOMPI REGISTRADO: {amount} ===")
    return {"status": "ok"}