from app.services.factus import create_factus_adjustment_note, get_factus_token
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.adjustment_note import AdjustmentNote, AdjustmentNoteItem
from app.models.support_document import SupportDocument, SupportDocumentItem
from app.models.client import Client
from app.models.company import Company
from app.core.config import settings
import httpx
import traceback

router = APIRouter()

CORRECTION_CONCEPTS = {
    1: "Devolución parcial de los bienes y/o no prestación parcial del servicio",
    2: "Anulación de documento soporte",
    3: "Rebaja o descuento parcial",
    4: "Ajuste de precio",
    5: "Otros",
}


# ── SCHEMAS ───────────────────────────────────────────────────────────────────

from app.schemas.adjustment_note import (
    AdjustmentNoteItemSchema,
    CreateAdjustmentNoteSchema,
    AdjustmentNoteItemResponse,
    ClientInfo,
    CompanyInfo,
    SupportDocumentInfo,
    AdjustmentNoteResponse
)


# ── HELPERS ───────────────────────────────────────────────────────────────────

def build_adjustment_note_reference(company_id: int, cn_id: int) -> str:
    year = datetime.now().year
    return f"NA-{year}-{company_id}-{cn_id:04d}"


def calc_totals(items: List[AdjustmentNoteItemSchema]):
    subtotal = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100)
        for item in items
    )
    tax_amount = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100) * (float(item.tax_rate) / 100)
        for item in items
    )
    return subtotal, tax_amount, subtotal + tax_amount


def build_factus_payload(cn, support_document, items, data) -> dict:
    return {
        "reference_code": cn.reference_code,
        "numbering_range_id": data.numbering_range_id,
        "payment_method_code": data.payment_method_code,
        "support_document_id": support_document.factus_id,
        "correction_concept_code": str(data.correction_concept_code),
        "observation": data.observation or "",
        "items": [
            {
                "code_reference": item.code_reference or f"ITEM-{i+1:03d}",
                "name": item.name,
                "quantity": item.quantity,
                "discount_rate": item.discount_rate,
                "price": item.price,
                "unit_measure_id": item.unit_measure_id,
                "standard_code_id": item.standard_code_id,
                **({"withholding_taxes": item.withholding_taxes} if item.withholding_taxes else {})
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
def get_adjustment_notes(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from sqlalchemy.orm import joinedload
    notes = db.query(AdjustmentNote).options(
        joinedload(AdjustmentNote.items)
    ).filter(
        AdjustmentNote.company_id == current_user["company_id"]
    ).order_by(AdjustmentNote.created_at.desc()).all()

    result = []
    for note in notes:
        client = db.query(Client).filter(Client.id == note.client_id).first()
        support_document = db.query(SupportDocument).filter(SupportDocument.id == note.support_document_id).first()
        result.append({
            "id": note.id,
            "reference_code": note.reference_code,
            "support_document_id": note.support_document_id,
            "client_id": note.client_id,
            "numbering_range_id": note.numbering_range_id,
            "correction_concept_code": note.correction_concept_code,
            "observation": note.observation or "",
            "payment_method_code": note.payment_method_code or "10",
            "status": note.status,
            "subtotal": note.subtotal or 0,
            "tax_amount": note.tax_amount or 0,
            "discount_amount": note.discount_amount or 0,
            "total": note.total or 0,
            "factus_bill_id": note.factus_bill_id,
            "factus_number": note.factus_number,
            "cufe": note.cufe,
            "qr_link": note.qr_link,
            "public_url": note.public_url,
            "created_at": note.created_at.isoformat() if note.created_at else None,
            "client": {
                "id": client.id,
                "name": client.name or "",
                "tax_id": getattr(client, "tax_id", None),
                "email": getattr(client, "email", None),
                "phone": getattr(client, "phone", None),
                "address": getattr(client, "address", None),
                "city": getattr(client, "city", None),
            } if client else None,
            "support_document": {
                "id": support_document.id,
                "reference_code": support_document.reference_code or "",
                "factus_number": support_document.factus_number,
                "factus_id": support_document.factus_id,
                "total": support_document.total or 0,
            } if support_document else None,
            "items": [
                {
                    "id": item.id,
                    "code_reference": item.code_reference or "",
                    "name": item.name or "",
                    "note": item.note or "",
                    "quantity": item.quantity or 0,
                    "price": item.price or 0,
                    "discount": item.discount or 0,
                    "discount_rate": item.discount_rate or 0,
                    "tax_rate": item.tax_rate or 0,
                    "unit_measure_id": item.unit_measure_id or 70,
                    "standard_code_id": item.standard_code_id or 1,
                    "is_excluded": item.is_excluded or 0,
                    "tribute_id": item.tribute_id or 1,
                    "withholding_taxes": item.withholding_taxes or [],
                    "total": item.total or 0,
                }
                for item in note.items
            ],
        })

    return result


@router.get("/correction-concepts")
def get_correction_concepts(current_user: dict = Depends(get_current_user)):
    return [{"code": k, "label": v} for k, v in CORRECTION_CONCEPTS.items()]

@router.get("/xml/{cn_id}")
async def download_xml_adjustment_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(AdjustmentNote).filter(
        AdjustmentNote.id == cn_id,
        AdjustmentNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota de ajuste no encontrada")
    if not cn.factus_number:
        raise HTTPException(status_code=400, detail="La nota de ajuste no tiene número DIAN asignado")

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
                f"{settings.FACTUS_BASE_URL}/v1/adjustment-notes/download-xml/{cn.factus_number}",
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
def create_adjustment_note_draft(
    data: CreateAdjustmentNoteSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    support_document = db.query(SupportDocument).filter(
        SupportDocument.id == data.support_document_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not support_document:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")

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

    cn = AdjustmentNote(
        company_id=current_user["company_id"],
        support_document_id=data.support_document_id,
        client_id=support_document.client_id,
        reference_code=f"NA-DRAFT-{datetime.now().timestamp()}",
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

    cn.reference_code = f"NA-{datetime.now().year}-{current_user['company_id']}-{cn.id:04d}-BORRADOR"
    db.commit()

    for item in data.items:
        item_total = sub(item) * (1 + (float(item.tax_rate) if item.tax_rate else 0) / 100)
        db_item = AdjustmentNoteItem(
            adjustment_note_id=cn.id,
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
            withholding_taxes=item.withholding_taxes if item.withholding_taxes else [],
            total=item_total
        )
        db.add(db_item)
    db.commit()
    return {"id": cn.id, "reference_code": cn.reference_code, "status": "draft"}

@router.put("/draft/{cn_id}")
def update_adjustment_note_draft(
    cn_id: int,
    data: CreateAdjustmentNoteSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(AdjustmentNote).filter(
        AdjustmentNote.id == cn_id,
        AdjustmentNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota de ajuste no encontrada")
    if cn.status == "validated":
        raise HTTPException(status_code=400, detail="No se pueden editar notas de ajuste validadas")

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

    if "-BORRADOR" in (cn.reference_code or ""):
        cn.reference_code = build_adjustment_note_reference(cn.company_id, cn.id)

    # Eliminar items anteriores y recrear
    db.query(AdjustmentNoteItem).filter(AdjustmentNoteItem.adjustment_note_id == cn.id).delete()
    db.commit()

    for item in data.items:
        item_total = sub(item) * (1 + (float(item.tax_rate) if item.tax_rate else 0) / 100)
        db_item = AdjustmentNoteItem(
            adjustment_note_id=cn.id,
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
            withholding_taxes=item.withholding_taxes if item.withholding_taxes else [],
            total=item_total
        )
        db.add(db_item)
    db.commit()
    db.refresh(cn)
    return {"id": cn.id, "reference_code": cn.reference_code, "status": cn.status}

@router.post("/send-email/{cn_id}")
async def send_email_adjustment_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(AdjustmentNote).filter(
        AdjustmentNote.id == cn_id,
        AdjustmentNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota de ajuste no encontrada")
    if not cn.factus_number:
        raise HTTPException(status_code=400, detail="La nota de ajuste no tiene número DIAN")
    if cn.status != "validated":
        raise HTTPException(status_code=400, detail="Solo se pueden enviar notas de ajuste validadas")

    client = db.query(Client).filter(Client.id == cn.client_id).first()
    if not client or not client.email:
        raise HTTPException(status_code=400, detail="El cliente no tiene email registrado")

    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/adjustment-notes/send-email/{cn.factus_number}",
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
async def create_adjustment_note(
    data: CreateAdjustmentNoteSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if not data.numbering_range_id:
        raise HTTPException(status_code=400, detail="El rango de numeración es requerido para emitir")

    support_document = db.query(SupportDocument).filter(
        SupportDocument.id == data.support_document_id,
        SupportDocument.company_id == current_user["company_id"],
        SupportDocument.status == "validated"
    ).first()
    if not support_document:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado o no está validado")

    if not support_document.factus_id:
        raise HTTPException(
            status_code=400,
            detail="Este documento soporte no tiene ID de Factus. Solo se pueden crear notas de ajuste para documentos emitidos."
        )

    client = db.query(Client).filter(Client.id == support_document.client_id).first()
    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()

    subtotal, tax_amount, total = calc_totals(data.items)

    cn = AdjustmentNote(
        company_id=current_user["company_id"],
        support_document_id=data.support_document_id,
        client_id=support_document.client_id,
        reference_code=f"NA-TEMP-{datetime.now().timestamp()}",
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

    cn.reference_code = build_adjustment_note_reference(current_user["company_id"], cn.id)
    db.commit()

    for item in data.items:
        item_total = item.price * item.quantity * (1 - item.discount_rate / 100) * (1 + float(item.tax_rate) / 100)
        db_item = AdjustmentNoteItem(
            adjustment_note_id=cn.id,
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
            withholding_taxes=item.withholding_taxes if item.withholding_taxes else [],
            total=item_total
        )
        db.add(db_item)
    db.commit()
    db.refresh(cn)

    try:
        payload = build_factus_payload(cn, support_document, data.items, data)
        token = await get_factus_token()

        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/adjustment-notes/validate",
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
            detail = response_data.get("message", "Error al crear nota de ajuste en Factus")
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
        bill = factus_data.get("adjustment_note", {})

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
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al emitir nota de ajuste: {str(e)}")

    company_obj = db.query(Company).filter(Company.id == cn.company_id).first()
    cn.company = company_obj
    return cn


@router.post("/{cn_id}/retry")
async def retry_adjustment_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(AdjustmentNote).filter(
        AdjustmentNote.id == cn_id,
        AdjustmentNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota de ajuste no encontrada")
    if cn.status not in ["error", "draft"]:
        raise HTTPException(status_code=400, detail="Solo se pueden reintentar notas en error o borrador")

    support_document = db.query(SupportDocument).filter(SupportDocument.id == cn.support_document_id).first()
    client = db.query(Client).filter(Client.id == cn.client_id).first()
    company = db.query(Company).filter(Company.id == cn.company_id).first()
    items = db.query(AdjustmentNoteItem).filter(AdjustmentNoteItem.adjustment_note_id == cn.id).all()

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
            self.withholding_taxes = item.withholding_taxes or []

    class DataProxy:
        def __init__(self, cn):
            self.numbering_range_id = cn.numbering_range_id
            self.correction_concept_code = cn.correction_concept_code
            self.observation = cn.observation or ""
            self.payment_method_code = cn.payment_method_code or "10"

    cn.reference_code = f"NA-{datetime.now().year}-{cn.company_id}-{cn.id:04d}-{int(datetime.now().timestamp())}"
    db.commit()

    payload = build_factus_payload(cn, support_document, [ItemProxy(i) for i in items], DataProxy(cn))

    print("RETRY PAYLOAD (Full):", payload)

    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/adjustment-notes/validate",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                json=payload,
                timeout=30
            )
            response_data = res.json()
            print(f"FACTUS RETRY HTTP STATUS: {res.status_code}")
            print("FACTUS RETRY RESPONSE:", response_data)

        if res.status_code == 500:
            print("Factus devolvió 500, reintentando con reference_code=REF001")
            payload["reference_code"] = "REF001"
            cn.reference_code = "REF001"
            db.commit()
            async with httpx.AsyncClient() as http_client:
                res = await http_client.post(
                    f"{settings.FACTUS_BASE_URL}/v1/adjustment-notes/validate",
                    headers={
                        "Authorization": f"Bearer {token}",
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    json=payload,
                    timeout=30
                )
                response_data = res.json()
                print(f"FACTUS RETRY REF001 HTTP STATUS: {res.status_code}")
                print("FACTUS RETRY REF001 RESPONSE:", response_data)

        if res.status_code not in [200, 201]:
            cn.status = "error"
            db.commit()

            detail = response_data.get("message", "Error al reintentar nota de ajuste")
            errors = response_data.get("data", {})
            if isinstance(errors, dict):
                msgs = []
                for v in errors.values():
                    if isinstance(v, list): msgs.extend(v)
                if msgs: detail = " | ".join(msgs)

            raise HTTPException(status_code=400, detail=detail)

        factus_data = response_data.get("data", {})
        bill = factus_data.get("adjustment_note", {})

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
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error al reintentar nota de ajuste: {str(e)}")

    return cn


@router.get("/{cn_id}")
def get_adjustment_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    from sqlalchemy.orm import joinedload
    note = db.query(AdjustmentNote).options(
        joinedload(AdjustmentNote.items)
    ).filter(
        AdjustmentNote.id == cn_id,
        AdjustmentNote.company_id == current_user["company_id"]
    ).first()
    if not note:
        raise HTTPException(status_code=404, detail="Nota de ajuste no encontrada")

    company = db.query(Company).filter(Company.id == note.company_id).first()
    client = db.query(Client).filter(Client.id == note.client_id).first()
    support_document = db.query(SupportDocument).filter(SupportDocument.id == note.support_document_id).first()

    return {
        "id": note.id,
        "reference_code": note.reference_code,
        "support_document_id": note.support_document_id,
        "client_id": note.client_id,
        "numbering_range_id": note.numbering_range_id,
        "correction_concept_code": note.correction_concept_code,
        "observation": note.observation or "",
        "payment_method_code": note.payment_method_code or "10",
        "status": note.status,
        "subtotal": note.subtotal or 0,
        "tax_amount": note.tax_amount or 0,
        "discount_amount": note.discount_amount or 0,
        "total": note.total or 0,
        "factus_bill_id": note.factus_bill_id,
        "factus_number": note.factus_number,
        "cufe": note.cufe,
        "qr_link": note.qr_link,
        "public_url": note.public_url,
        "created_at": note.created_at.isoformat() if note.created_at else None,
        "company": {
            "name": company.name or "",
            "tax_id": getattr(company, "tax_id", None),
            "email": getattr(company, "email", None),
            "phone": getattr(company, "phone", None),
            "address": getattr(company, "address", None),
            "city": getattr(company, "city", None),
            "logo_url": getattr(company, "logo_url", None),
        } if company else None,
        "client": {
            "id": client.id,
            "name": client.name or "",
            "tax_id": getattr(client, "tax_id", None),
            "email": getattr(client, "email", None),
            "phone": getattr(client, "phone", None),
            "address": getattr(client, "address", None),
            "city": getattr(client, "city", None),
        } if client else None,
        "support_document": {
            "id": support_document.id,
            "reference_code": support_document.reference_code or "",
            "factus_number": support_document.factus_number,
            "factus_id": support_document.factus_id,
            "total": support_document.total or 0,
        } if support_document else None,
        "items": [
            {
                "id": item.id,
                "code_reference": item.code_reference or "",
                "name": item.name or "",
                "note": item.note or "",
                "quantity": item.quantity or 0,
                "price": item.price or 0,
                "discount": item.discount or 0,
                "discount_rate": item.discount_rate or 0,
                "tax_rate": item.tax_rate or 0,
                "unit_measure_id": item.unit_measure_id or 70,
                "standard_code_id": item.standard_code_id or 1,
                "is_excluded": item.is_excluded or 0,
                "tribute_id": item.tribute_id or 1,
                "withholding_taxes": item.withholding_taxes or [],
                "total": item.total or 0,
            }
            for item in note.items
        ],
    }


@router.delete("/{cn_id}")
def delete_adjustment_note(
    cn_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    cn = db.query(AdjustmentNote).filter(
        AdjustmentNote.id == cn_id,
        AdjustmentNote.company_id == current_user["company_id"]
    ).first()
    if not cn:
        raise HTTPException(status_code=404, detail="Nota de ajuste no encontrada")
    if cn.status == "validated":
        raise HTTPException(status_code=400, detail="No se pueden eliminar notas de ajuste validadas")

    db.delete(cn)
    db.commit()
    return {"message": "Nota de ajuste eliminada"}