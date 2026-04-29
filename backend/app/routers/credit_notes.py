from app.services.factus import get_factus_token
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.credit_note import CreditNote, CreditNoteItem
from app.models.invoice import Invoice, InvoiceItem
from app.models.client import Client
from app.models.company import Company
from app.core.config import settings
import httpx

router = APIRouter()

CORRECTION_CONCEPTS = {
    1: "Devolución parcial de los bienes y/o no prestación parcial del servicio",
    2: "Anulación de factura electrónica",
    3: "Rebaja o descuento parcial",
    4: "Ajuste de precio",
    5: "Otros",
}


# ── SCHEMAS ───────────────────────────────────────────────────────────────────

from app.schemas.credit_note import (
    CreditNoteItemSchema,
    CreateCreditNoteSchema,
    CreditNoteItemResponse,
    ClientInfo,
    CompanyInfo,
    InvoiceInfo,
    CreditNoteResponse
)


# ── HELPERS ───────────────────────────────────────────────────────────────────

def build_credit_note_reference(company_id: int, cn_id: int) -> str:
    year = datetime.now().year
    return f"NC-{year}-{company_id}-{cn_id:04d}"


def calc_totals(items: List[CreditNoteItemSchema]):
    subtotal = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100)
        for item in items
    )
    tax_amount = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100) * (float(item.tax_rate) / 100)
        for item in items
    )
    return subtotal, tax_amount, subtotal + tax_amount


def build_factus_payload(cn, invoice, client, company, items, data) -> dict:
    return {
        "numbering_range_id": data.numbering_range_id,
        "correction_concept_code": data.correction_concept_code,
        "customization_id": 20,
        "bill_id": invoice.factus_bill_id,
        "reference_code": cn.reference_code,
        "send_email": False,
        "observation": data.observation or "",
        "payment_method_code": data.payment_method_code,
        "billing_period": {
            "start_date": str(date.today()),
            "start_time": "00:00:00",
            "end_date": str(date.today()),
            "end_time": "23:59:59"
        },
        "establishment": {
            "name": company.name or "",
            "address": company.address or "",
            "phone_number": company.phone or "",
            "email": company.email or "",
            "municipality_id": "980"
        },
        "customer": {
            "identification": client.tax_id or "",
            "dv": "",
            "company": client.name or "",
            "trade_name": client.name or "",
            "names": getattr(client, 'contact_name', None) or client.name or "",
            "address": client.address or "",
            "email": client.email or "",
            "phone": client.phone or "",
            "legal_organization_id": "2",
            "tribute_id": "21",
            "identification_document_id": "3",
            "municipality_id": "980"
        },
        "items": [
            {
                "note": item.note or "",
                "code_reference": item.code_reference or f"ITEM-{i+1:03d}",
                "name": item.name,
                "quantity": item.quantity,
                "discount_rate": item.discount_rate,
                "price": item.price,
                "tax_rate": item.tax_rate,
                "unit_measure_id": item.unit_measure_id,
                "standard_code_id": item.standard_code_id,
                "is_excluded": item.is_excluded,
                "tribute_id": item.tribute_id,
                "withholding_taxes": []
            }
            for i, item in enumerate(items)
        ]
    }


def parse_error(detail):
    if isinstance(detail, str):
        return detail
    if isinstance(detail, list):
        return " | ".join(e.get("msg", str(e)) for e in detail if isinstance(e, dict))
    return "Error desconocido"


# ── ENDPOINTS — rutas estáticas PRIMERO, dinámicas al final ──────────────────

@router.get("/")
def get_credit_notes(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    notes = db.query(CreditNote).filter(
        CreditNote.company_id == current_user["company_id"]
    ).order_by(CreditNote.created_at.desc()).all()

    result = []
    for note in notes:
        company = db.query(Company).filter(Company.id == note.company_id).first()
        client = db.query(Client).filter(Client.id == note.client_id).first()
        invoice = db.query(Invoice).filter(Invoice.id == note.invoice_id).first()
        note.company = company
        note.client = client
        note.invoice = invoice
        result.append(note)

    return result


@router.get("/correction-concepts")
def get_correction_concepts(current_user: dict = Depends(get_current_user)):
    return [{"code": k, "label": v} for k, v in CORRECTION_CONCEPTS.items()]

@router.get("/xml/{cn_id}")
async def download_xml_credit_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(CreditNote).filter(
        CreditNote.id == cn_id,
        CreditNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota crédito no encontrada")
    if not cn.factus_number:
        raise HTTPException(status_code=400, detail="La nota crédito no tiene número DIAN asignado")

    try:
        async with httpx.AsyncClient() as client:
            token_res = await client.post(
                f"{settings.FACTUS_BASE_URL}/oauth/token",
                data={
                    "grant_type": "password",
                    "username": settings.FACTUS_EMAIL,
                    "password": settings.FACTUS_PASSWORD,
                    "client_id": settings.FACTUS_CLIENT_ID,
                    "client_secret": settings.FACTUS_CLIENT_SECRET,
                }
            )
            token = token_res.json().get("access_token")

            res = await client.get(
                f"{settings.FACTUS_BASE_URL}/v1/credit-notes/download-xml/{cn.factus_number}",
                headers={"Authorization": f"Bearer {token}"}
            )
            data = res.json()

        if data.get("status") != "OK":
            raise HTTPException(status_code=500, detail=f"Error Factus: {data.get('message', 'Error desconocido')}")

        return {
            "file_name": data["data"]["file_name"],
            "xml_base_64_encoded": data["data"]["xml_base_64_encoded"]
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/draft")
def create_credit_note_draft(
    data: CreateCreditNoteSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == data.invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")

    def sub(item):
        p = float(item.price) if item.price else 0
        q = float(item.quantity) if item.quantity else 1
        dr = float(item.discount_rate) if item.discount_rate else 0
        return p * q * (1 - dr / 100)

    def tax(item):
        tr = float(item.tax_rate) if item.tax_rate else 0
        return sub(item) * (tr / 100)

    subtotal = sum(sub(i) for i in data.items)
    tax_amount = sum(tax(i) for i in data.items)
    total = subtotal + tax_amount

    cn = CreditNote(
        company_id=current_user["company_id"],
        invoice_id=data.invoice_id,
        client_id=invoice.client_id,
        reference_code=f"NC-DRAFT-{datetime.now().timestamp()}",
        numbering_range_id=data.numbering_range_id or 0,
        correction_concept_code=data.correction_concept_code,
        observation=data.observation or "",
        payment_method_code=data.payment_method_code,
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        status="draft"
    )
    db.add(cn)
    db.commit()
    db.refresh(cn)

    cn.reference_code = f"NC-{datetime.now().year}-{current_user['company_id']}-{cn.id:04d}-BORRADOR"
    db.commit()

    for item in data.items:
        item_total = sub(item) * (1 + (float(item.tax_rate) if item.tax_rate else 0) / 100)
        db_item = CreditNoteItem(
            credit_note_id=cn.id,
            code_reference=item.code_reference or "",
            name=item.name,
            note=item.note or "",
            quantity=float(item.quantity),
            price=float(item.price),
            discount=float(item.discount),
            discount_rate=float(item.discount_rate),
            tax_rate=float(item.tax_rate),
            unit_measure_id=item.unit_measure_id,
            standard_code_id=item.standard_code_id,
            is_excluded=item.is_excluded,
            tribute_id=item.tribute_id,
            total=item_total
        )
        db.add(db_item)
    db.commit()
    return {"id": cn.id, "reference_code": cn.reference_code, "status": "draft"}

@router.put("/draft/{cn_id}")
def update_credit_note_draft(
    cn_id: int,
    data: CreateCreditNoteSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(CreditNote).filter(
        CreditNote.id == cn_id,
        CreditNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota crédito no encontrada")
    if cn.status == "validated":
        raise HTTPException(status_code=400, detail="No se pueden editar notas crédito validadas")

    def sub(item):
        p = float(item.price) if item.price else 0
        q = float(item.quantity) if item.quantity else 1
        dr = float(item.discount_rate) if item.discount_rate else 0
        return p * q * (1 - dr / 100)

    def tax(item):
        tr = float(item.tax_rate) if item.tax_rate else 0
        return sub(item) * (tr / 100)

    subtotal = sum(sub(i) for i in data.items)
    tax_amount = sum(tax(i) for i in data.items)
    total = subtotal + tax_amount

    cn.numbering_range_id = data.numbering_range_id or cn.numbering_range_id
    cn.correction_concept_code = data.correction_concept_code
    cn.observation = data.observation or ""
    cn.payment_method_code = data.payment_method_code
    cn.subtotal = subtotal
    cn.tax_amount = tax_amount
    cn.total = total

    # Eliminar items anteriores y recrear
    db.query(CreditNoteItem).filter(CreditNoteItem.credit_note_id == cn.id).delete()
    db.commit()

    for item in data.items:
        item_total = sub(item) * (1 + (float(item.tax_rate) if item.tax_rate else 0) / 100)
        db_item = CreditNoteItem(
            credit_note_id=cn.id,
            code_reference=item.code_reference or "",
            name=item.name,
            note=item.note or "",
            quantity=float(item.quantity),
            price=float(item.price),
            discount=float(item.discount),
            discount_rate=float(item.discount_rate),
            tax_rate=float(item.tax_rate),
            unit_measure_id=item.unit_measure_id,
            standard_code_id=item.standard_code_id,
            is_excluded=item.is_excluded,
            tribute_id=item.tribute_id,
            total=item_total
        )
        db.add(db_item)
    db.commit()
    db.refresh(cn)
    return {"id": cn.id, "reference_code": cn.reference_code, "status": cn.status}

@router.post("/send-email/{cn_id}")
async def send_email_credit_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(CreditNote).filter(
        CreditNote.id == cn_id,
        CreditNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota crédito no encontrada")
    if not cn.factus_number:
        raise HTTPException(status_code=400, detail="La nota crédito no tiene número DIAN")
    if cn.status != "validated":
        raise HTTPException(status_code=400, detail="Solo se pueden enviar notas crédito validadas")

    client = db.query(Client).filter(Client.id == cn.client_id).first()
    if not client or not client.email:
        raise HTTPException(status_code=400, detail="El cliente no tiene email registrado")

    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/credit-notes/send-email/{cn.factus_number}",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                },
                json={"email": client.email}
            )
            resp_data = res.json()
            if resp_data.get("status") != "OK":
                errors = resp_data.get("data", {}).get("errors", {})
                msgs = []
                for v in errors.values():
                    if isinstance(v, list):
                        msgs.extend(v)
                detail = ' '.join(msgs) if msgs else resp_data.get("message", "Error al enviar el correo")
                raise HTTPException(status_code=400, detail=detail)

        return {"message": f"Correo enviado correctamente a {client.email}"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/")
async def create_credit_note(
    data: CreateCreditNoteSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if not data.numbering_range_id:
        raise HTTPException(status_code=400, detail="El rango de numeración es requerido para emitir")

    invoice = db.query(Invoice).filter(
        Invoice.id == data.invoice_id,
        Invoice.company_id == current_user["company_id"],
        Invoice.status == "validated"
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada o no está validada")

    if not invoice.factus_bill_id:
        raise HTTPException(
            status_code=400,
            detail="Esta factura no tiene ID de Factus. Solo se pueden crear notas crédito para facturas emitidas después de la actualización."
        )

    client = db.query(Client).filter(Client.id == invoice.client_id).first()
    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()

    subtotal, tax_amount, total = calc_totals(data.items)

    cn = CreditNote(
        company_id=current_user["company_id"],
        invoice_id=data.invoice_id,
        client_id=invoice.client_id,
        reference_code=f"NC-TEMP-{datetime.now().timestamp()}",
        numbering_range_id=data.numbering_range_id,
        correction_concept_code=data.correction_concept_code,
        observation=data.observation,
        payment_method_code=data.payment_method_code,
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        status="draft"
    )
    db.add(cn)
    db.commit()
    db.refresh(cn)

    cn.reference_code = build_credit_note_reference(current_user["company_id"], cn.id)
    db.commit()

    for item in data.items:
        item_total = item.price * item.quantity * (1 - item.discount_rate / 100) * (1 + float(item.tax_rate) / 100)
        db_item = CreditNoteItem(
            credit_note_id=cn.id,
            code_reference=item.code_reference or "",
            name=item.name,
            note=item.note or "",
            quantity=item.quantity,
            price=item.price,
            discount=item.discount,
            discount_rate=item.discount_rate,
            tax_rate=float(item.tax_rate),
            unit_measure_id=item.unit_measure_id,
            standard_code_id=item.standard_code_id,
            is_excluded=item.is_excluded,
            tribute_id=item.tribute_id,
            total=item_total
        )
        db.add(db_item)
    db.commit()
    db.refresh(cn)

    try:
        payload = build_factus_payload(cn, invoice, client, company, data.items, data)
        token = await get_factus_token()

        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/credit-notes/validate",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                json=payload,
                timeout=30
            )
            response_data = res.json()

        if res.status_code not in [200, 201]:
            cn.status = "error"
            db.commit()
            detail = response_data.get("message", "Error al crear nota crédito en Factus")
            errors = response_data.get("data", {})
            if isinstance(errors, dict):
                msgs = []
                for v in errors.values():
                    if isinstance(v, list):
                        msgs.extend(v)
                if msgs:
                    detail = " | ".join(msgs)
            raise HTTPException(status_code=400, detail=detail)

        factus_data = response_data.get("data", {})
        bill = factus_data.get("credit_note", {})

        cn.factus_bill_id = bill.get("id")
        cn.factus_number = bill.get("number")
        cn.cufe = bill.get("cufe")
        cn.qr_link = bill.get("qr")
        cn.public_url = bill.get("public_url")
        cn.status = "validated"
        db.commit()
        db.refresh(cn)

    except HTTPException:
        raise
    except Exception as e:
        cn.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

    company_obj = db.query(Company).filter(Company.id == cn.company_id).first()
    cn.company = company_obj
    return cn


@router.post("/{cn_id}/retry")
async def retry_credit_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(CreditNote).filter(
        CreditNote.id == cn_id,
        CreditNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota crédito no encontrada")
    if cn.status not in ["error", "draft"]:
        raise HTTPException(status_code=400, detail="Solo se pueden reintentar notas en error o borrador")

    invoice = db.query(Invoice).filter(Invoice.id == cn.invoice_id).first()
    client = db.query(Client).filter(Client.id == cn.client_id).first()
    company = db.query(Company).filter(Company.id == cn.company_id).first()
    items = db.query(CreditNoteItem).filter(CreditNoteItem.credit_note_id == cn.id).all()

    class ItemProxy:
        def __init__(self, item):
            self.code_reference = item.code_reference or ""
            self.name = item.name
            self.note = item.note or ""
            self.quantity = item.quantity
            self.price = item.price
            self.discount = item.discount
            self.discount_rate = item.discount_rate
            self.tax_rate = f"{item.tax_rate:.2f}"
            self.unit_measure_id = item.unit_measure_id
            self.standard_code_id = item.standard_code_id
            self.is_excluded = item.is_excluded
            self.tribute_id = item.tribute_id

    class DataProxy:
        def __init__(self, cn):
            self.numbering_range_id = cn.numbering_range_id
            self.correction_concept_code = cn.correction_concept_code
            self.observation = cn.observation or ""
            self.payment_method_code = cn.payment_method_code or "10"

    try:
        payload = build_factus_payload(cn, invoice, client, company, [ItemProxy(i) for i in items], DataProxy(cn))
        token = await get_factus_token()

        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/credit-notes/validate",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                json=payload,
                timeout=30
            )
            response_data = res.json()

        if res.status_code not in [200, 201]:
            cn.status = "error"
            db.commit()
            raise HTTPException(status_code=400, detail=response_data.get("message", "Error al reintentar"))

        factus_data = response_data.get("data", {})
        bill = factus_data.get("credit_note", {})

        cn.factus_bill_id = bill.get("id")
        cn.factus_number = bill.get("number")
        cn.cufe = bill.get("cufe")
        cn.qr_link = bill.get("qr")
        cn.public_url = bill.get("public_url")
        cn.status = "validated"
        db.commit()
        db.refresh(cn)

    except HTTPException:
        raise
    except Exception as e:
        cn.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

    return cn


@router.get("/{cn_id}", response_model=CreditNoteResponse)
def get_credit_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    note = db.query(CreditNote).filter(
        CreditNote.id == cn_id,
        CreditNote.company_id == current_user["company_id"]
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Nota crédito no encontrada")

    company = db.query(Company).filter(Company.id == note.company_id).first()
    client = db.query(Client).filter(Client.id == note.client_id).first()
    invoice = db.query(Invoice).filter(Invoice.id == note.invoice_id).first()
    note.company = company
    note.client = client
    note.invoice = invoice
    return note


@router.delete("/{cn_id}")
def delete_credit_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(CreditNote).filter(
        CreditNote.id == cn_id,
        CreditNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota crédito no encontrada")
    if cn.status == "validated":
        raise HTTPException(status_code=400, detail="No se pueden eliminar notas crédito validadas")

    db.delete(cn)
    db.commit()
    return {"message": "Nota crédito eliminada"}