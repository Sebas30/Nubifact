from app.services.factus import get_factus_token
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, date
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.support_document import SupportDocument, SupportDocumentItem
from app.models.client import Client
from app.models.company import Company
from app.core.config import settings
import httpx

router = APIRouter()

# ── SCHEMAS ───────────────────────────────────────────────────────────────────

from app.schemas.support_document import (
    SupportDocumentItemSchema,
    CreateSupportDocumentSchema,
    UpdateSupportDocumentSchema
)

# ── HELPERS ───────────────────────────────────────────────────────────────────

def calc_totals(items: List[SupportDocumentItemSchema]):
    subtotal = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100)
        for item in items
    )
    tax_amount = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100) * (float(item.tax_rate) / 100)
        for item in items
    )
    return subtotal, tax_amount, subtotal + tax_amount

def build_reference_code(company_id: int, sd_id: int) -> str:
    year = datetime.now().year
    return f"SD-{year}-{company_id}-{sd_id:04d}"

def build_factus_payload(sd: SupportDocument, client: Client, company: Company, items, data) -> dict:
    return {
        "numbering_range_id": data.numbering_range_id,
        "reference_code": sd.reference_code,
        "observation": data.observation or "",
        "payment_method_code": data.payment_method_code,
        "send_email": False,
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
        "provider": {
            "identification": client.tax_id or "",
            "dv": "",
            "graphic_representation_name": client.name or "",
            "trade_name": client.name or "",
            "names": getattr(client, 'contact_name', None) or client.name or "",
            "address": client.address or "",
            "email": client.email or "",
            "phone": client.phone or "",
            "legal_organization_id": "1",
            "tribute_id": "21",
            "identification_document_id": "6",
            "country_code": "CO",
            "municipality_id": "980"
        },
        "items": [
            {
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

def save_items(db: Session, sd_id: int, items: List[SupportDocumentItemSchema]):
    db.query(SupportDocumentItem).filter(SupportDocumentItem.support_document_id == sd_id).delete()
    db.commit()
    for item in items:
        subtotal = float(item.price) * float(item.quantity) * (1 - float(item.discount_rate) / 100)
        item_total = subtotal * (1 + float(item.tax_rate) / 100)
        db_item = SupportDocumentItem(
            support_document_id=sd_id,
            code_reference=item.code_reference or "",
            name=item.name,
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

def parse_error(err):
    detail = err.response.data.get("detail") if hasattr(err, 'response') else str(err)
    if isinstance(detail, str): return detail
    if isinstance(detail, list): return " | ".join(e.get("msg", str(e)) for e in detail)
    return "Error desconocido"

def sd_to_dict(sd: SupportDocument) -> dict:
    return {
        "id": sd.id,
        "reference_code": sd.reference_code,
        "client_id": sd.client_id,
        "client": {
            "id": sd.client.id,
            "name": sd.client.name,
            "tax_id": sd.client.tax_id,
            "email": sd.client.email,
            "phone": sd.client.phone,
            "address": sd.client.address,
            "city": sd.client.city,
        } if sd.client else None,
        "company": {
            "name": sd.company.name,
            "tax_id": sd.company.tax_id,
            "email": sd.company.email,
            "phone": sd.company.phone,
            "address": sd.company.address,
            "city": sd.company.city,
            "logo_url": sd.company.logo_url,
        } if sd.company else None,
        "numbering_range_id": sd.numbering_range_id,
        "payment_method_code": sd.payment_method_code,
        "observation": sd.observation,
        "subtotal": sd.subtotal,
        "tax_amount": sd.tax_amount,
        "discount_amount": sd.discount_amount,
        "total": sd.total,
        "status": sd.status,
        "factus_id": sd.factus_id,
        "factus_number": sd.factus_number,
        "cuds": sd.cuds,
        "qr_link": sd.qr_link,
        "public_url": sd.public_url,
        "created_at": sd.created_at.isoformat(),
        "items": [
            {
                "id": item.id,
                "code_reference": item.code_reference,
                "name": item.name,
                "quantity": item.quantity,
                "price": item.price,
                "discount": item.discount,
                "discount_rate": item.discount_rate,
                "tax_rate": item.tax_rate,
                "unit_measure_id": item.unit_measure_id,
                "standard_code_id": item.standard_code_id,
                "is_excluded": item.is_excluded,
                "tribute_id": item.tribute_id,
                "total": item.total,
            }
            for item in sd.items
        ]
    }

# ── ENDPOINTS — estáticas primero, dinámicas al final ─────────────────────────

@router.get("/")
def get_support_documents(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    docs = db.query(SupportDocument).filter(
        SupportDocument.company_id == current_user["company_id"]
    ).order_by(SupportDocument.created_at.desc()).all()
    return [sd_to_dict(sd) for sd in docs]


@router.post("/draft")
def create_support_document_draft(
    data: CreateSupportDocumentSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    client = db.query(Client).filter(
        Client.id == data.client_id,
        Client.company_id == current_user["company_id"]
    ).first()
    if not client:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")

    subtotal, tax_amount, total = calc_totals(data.items)

    sd = SupportDocument(
        company_id=current_user["company_id"],
        client_id=data.client_id,
        reference_code=f"SD-DRAFT-{datetime.now().timestamp()}",
        numbering_range_id=data.numbering_range_id or 0,
        payment_method_code=data.payment_method_code,
        observation=data.observation or "",
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        status="draft"
    )
    db.add(sd)
    db.commit()
    db.refresh(sd)

    sd.reference_code = f"SD-{datetime.now().year}-{current_user['company_id']}-{sd.id:04d}-BORRADOR"
    db.commit()

    save_items(db, sd.id, data.items)
    db.refresh(sd)
    return sd_to_dict(sd)


@router.put("/draft/{sd_id}")
def update_support_document_draft(
    sd_id: int,
    data: UpdateSupportDocumentSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    sd = db.query(SupportDocument).filter(
        SupportDocument.id == sd_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not sd:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")
    if sd.status == "validated":
        raise HTTPException(status_code=400, detail="No se pueden editar documentos validados")

    client = db.query(Client).filter(
        Client.id == data.client_id,
        Client.company_id == current_user["company_id"]
    ).first()
    if not client:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")

    subtotal, tax_amount, total = calc_totals(data.items)

    sd.client_id = data.client_id
    sd.numbering_range_id = data.numbering_range_id or sd.numbering_range_id
    sd.payment_method_code = data.payment_method_code
    sd.observation = data.observation or ""
    sd.subtotal = subtotal
    sd.tax_amount = tax_amount
    sd.total = total

    db.commit()
    save_items(db, sd.id, data.items)
    db.refresh(sd)
    return sd_to_dict(sd)


@router.post("/send-email/{sd_id}")
async def send_email_support_document(
    sd_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    sd = db.query(SupportDocument).filter(
        SupportDocument.id == sd_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not sd:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")
    if sd.status != "validated":
        raise HTTPException(status_code=400, detail="Solo se pueden enviar documentos validados")
    if not sd.factus_number:
        raise HTTPException(status_code=400, detail="El documento no tiene número DIAN")

    client = db.query(Client).filter(Client.id == sd.client_id).first()
    if not client or not client.email:
        raise HTTPException(status_code=400, detail="El proveedor no tiene email registrado")

    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/support-documents/send-email/{sd.factus_number}",
                headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                json={"email": client.email}
            )
            resp_data = res.json()
            if resp_data.get("status") != "OK":
                raise HTTPException(status_code=400, detail=resp_data.get("message", "Error al enviar correo"))
        return {"message": f"Correo enviado correctamente a {client.email}"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/xml/{sd_id}")
async def download_xml_support_document(
    sd_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    sd = db.query(SupportDocument).filter(
        SupportDocument.id == sd_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not sd:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")
    if not sd.factus_number:
        raise HTTPException(status_code=400, detail="El documento no tiene número DIAN asignado")

    try:
        token = await get_factus_token()
        async with httpx.AsyncClient() as http_client:
            res = await http_client.get(
                f"{settings.FACTUS_BASE_URL}/v1/support-documents/download-xml/{sd.factus_number}",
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


@router.post("/")
async def create_support_document(
    data: CreateSupportDocumentSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    if not data.numbering_range_id:
        raise HTTPException(status_code=400, detail="El rango de numeración es requerido para emitir")

    client = db.query(Client).filter(
        Client.id == data.client_id,
        Client.company_id == current_user["company_id"]
    ).first()
    if not client:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado")

    company = db.query(Company).filter(Company.id == current_user["company_id"]).first()
    subtotal, tax_amount, total = calc_totals(data.items)

    sd = SupportDocument(
        company_id=current_user["company_id"],
        client_id=data.client_id,
        reference_code=f"SD-TEMP-{datetime.now().timestamp()}",
        numbering_range_id=data.numbering_range_id,
        payment_method_code=data.payment_method_code,
        observation=data.observation or "",
        subtotal=subtotal,
        tax_amount=tax_amount,
        total=total,
        status="draft"
    )
    db.add(sd)
    db.commit()
    db.refresh(sd)

    sd.reference_code = build_reference_code(current_user["company_id"], sd.id)
    db.commit()

    save_items(db, sd.id, data.items)
    db.refresh(sd)

    try:
        payload = build_factus_payload(sd, client, company, data.items, data)
        token = await get_factus_token()

        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/support-documents/validate",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                json=payload,
                timeout=30
            )
            response_data = res.json()

        print("FACTUS SUPPORT DOC:", response_data)

        if res.status_code not in [200, 201]:
            sd.status = "error"
            db.commit()
            detail = response_data.get("message", "Error al crear documento soporte en Factus")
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
        doc = factus_data.get("support_document", {})

        sd.factus_id = doc.get("id")
        sd.factus_number = doc.get("number")
        sd.cuds = doc.get("cuds")
        sd.qr_link = doc.get("qr")
        sd.public_url = doc.get("public_url")
        sd.status = "validated"
        db.commit()
        db.refresh(sd)

    except HTTPException:
        raise
    except Exception as e:
        sd.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

    return sd_to_dict(sd)


@router.post("/{sd_id}/retry")
async def retry_support_document(
    sd_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    sd = db.query(SupportDocument).filter(
        SupportDocument.id == sd_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not sd:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")
    if sd.status not in ["error", "draft"]:
        raise HTTPException(status_code=400, detail="Solo se pueden reintentar documentos en error o borrador")

    client = db.query(Client).filter(Client.id == sd.client_id).first()
    company = db.query(Company).filter(Company.id == sd.company_id).first()
    items = db.query(SupportDocumentItem).filter(SupportDocumentItem.support_document_id == sd.id).all()

    class ItemProxy:
        def __init__(self, item):
            self.code_reference = item.code_reference or ""
            self.name = item.name
            self.quantity = item.quantity
            self.price = item.price
            self.discount = item.discount
            self.discount_rate = item.discount_rate
            self.tax_rate = f"{item.tax_rate:.2f}"
            self.unit_measure_id = item.unit_measure_id
            self.standard_code_id = item.standard_code_id
            self.is_excluded = item.is_excluded
            self.tribute_id = item.tribute_id
            self.withholding_taxes = []

    class DataProxy:
        def __init__(self, sd):
            self.numbering_range_id = sd.numbering_range_id
            self.observation = sd.observation or ""
            self.payment_method_code = sd.payment_method_code or "10"

    try:
        payload = build_factus_payload(sd, client, company, [ItemProxy(i) for i in items], DataProxy(sd))
        token = await get_factus_token()

        async with httpx.AsyncClient() as http_client:
            res = await http_client.post(
                f"{settings.FACTUS_BASE_URL}/v1/support-documents/validate",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                json=payload,
                timeout=30
            )
            response_data = res.json()

        print("=== PAYLOAD RETRY ===")
        print(payload)
        print("=== FACTUS RETRY RESPONSE ===")
        print(response_data)

        if res.status_code not in [200, 201]:
            sd.status = "error"
            db.commit()
            raise HTTPException(status_code=400, detail=response_data.get("message", "Error al reintentar"))

        factus_data = response_data.get("data", {})
        doc = factus_data.get("support_document", {})

        sd.factus_id = doc.get("id")
        sd.factus_number = doc.get("number")
        sd.cuds = doc.get("cuds")
        sd.qr_link = doc.get("qr")
        sd.public_url = doc.get("public_url")
        sd.status = "validated"
        db.commit()
        db.refresh(sd)

    except HTTPException:
        raise
    except Exception as e:
        sd.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

    return sd_to_dict(sd)


@router.get("/{sd_id}")
def get_support_document(
    sd_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    sd = db.query(SupportDocument).filter(
        SupportDocument.id == sd_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not sd:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")
    return sd_to_dict(sd)


@router.delete("/{sd_id}")
def delete_support_document(
    sd_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    sd = db.query(SupportDocument).filter(
        SupportDocument.id == sd_id,
        SupportDocument.company_id == current_user["company_id"]
    ).first()
    if not sd:
        raise HTTPException(status_code=404, detail="Documento soporte no encontrado")
    if sd.status == "validated":
        raise HTTPException(status_code=400, detail="No se pueden eliminar documentos validados")
    db.delete(sd)
    db.commit()
    return {"message": "Documento soporte eliminado"}