from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel, validator
from typing import Optional, List
from datetime import datetime
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.invoice import Invoice, InvoiceItem
from app.models.client import Client
from app.models.company import Company
from sqlalchemy import func, extract
from datetime import date
from app.services.factus import (
    create_factus_invoice,
    get_numbering_ranges,
    get_municipalities,
    get_tributes,
    get_measurement_units,
    get_countries
)

router = APIRouter()


from app.schemas.invoice import (
    WithholdingTaxSchema,
    InvoiceItemSchema,
    CustomerSchema,
    CreateInvoiceSchema,
    ClientInfo,
    CompanyInfo,
    InvoiceItemResponse,
    InvoiceResponse
)


def build_reference_code(company_id: int, invoice_id: int) -> str:
    year = datetime.now().year
    return f"NUBI-{year}-{company_id}-{invoice_id:04d}"


def build_factus_payload(reference_code: str, data: CreateInvoiceSchema) -> dict:
    items = []
    for item in data.items:
        items.append({
            "code_reference": item.code_reference,
            "name": item.name,
            "quantity": item.quantity,
            "discount": item.discount,
            "discount_rate": item.discount_rate,
            "price": item.price,
            "tax_rate": item.tax_rate,
            "unit_measure_id": item.unit_measure_id,
            "standard_code_id": item.standard_code_id,
            "is_excluded": item.is_excluded,
            "tribute_id": item.tribute_id,
            "withholding_taxes": [
                {
                    "code": wt.code,
                    "withholding_tax_rate": wt.withholding_tax_rate
                }
                for wt in item.withholding_taxes
            ]
        })

    return {
        "document": data.document,
        "numbering_range_id": data.numbering_range_id,
        "reference_code": reference_code,
        "observation": data.observation or "",
        "payment_method_code": data.payment_method_code,
        "customer": {
            "identification": data.customer.identification,
            "dv": data.customer.dv or "",
            "company": data.customer.company or "",
            "trade_name": data.customer.trade_name or "",
            "names": data.customer.names,
            "address": data.customer.address or "",
            "email": data.customer.email or "",
            "phone": data.customer.phone or "",
            "legal_organization_id": data.customer.legal_organization_id,
            "tribute_id": data.customer.tribute_id,
            "identification_document_id": data.customer.identification_document_id,
            "municipality_id": data.customer.municipality_id
        },
        "items": items
    }


# ── RUTAS ESTÁTICAS ───────────────────────────────────────────────────────────

@router.get("/numbering-ranges")
async def numbering_ranges(current_user: dict = Depends(get_current_user)):
    try:
        return await get_numbering_ranges()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/municipalities")
async def municipalities(
    name: str = Query(default=""),
    current_user: dict = Depends(get_current_user)
):
    try:
        return await get_municipalities(name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/tributes")
async def tributes(
    name: str = Query(default=""),
    current_user: dict = Depends(get_current_user)
):
    try:
        return await get_tributes(name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/measurement-units")
async def measurement_units(
    name: str = Query(default=""),
    current_user: dict = Depends(get_current_user)
):
    try:
        return await get_measurement_units(name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/countries")
async def countries(
    name: str = Query(default=""),
    current_user: dict = Depends(get_current_user)
):
    try:
        return await get_countries(name)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stats/dashboard")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    company_id = current_user["company_id"]
    current_year = date.today().year
    current_month = date.today().month

    facturas_mes = db.query(Invoice).filter(
        Invoice.company_id == company_id,
        extract('year', Invoice.created_at) == current_year,
        extract('month', Invoice.created_at) == current_month,
        Invoice.status == 'validated'
    ).count()

    ingresos_mes = db.query(func.sum(Invoice.total)).filter(
        Invoice.company_id == company_id,
        extract('year', Invoice.created_at) == current_year,
        extract('month', Invoice.created_at) == current_month,
        Invoice.status == 'validated'
    ).scalar() or 0

    meses = []
    for i in range(5, -1, -1):
        mes_num = current_month - i
        año = current_year
        if mes_num <= 0:
            mes_num += 12
            año -= 1

        count = db.query(Invoice).filter(
            Invoice.company_id == company_id,
            extract('year', Invoice.created_at) == año,
            extract('month', Invoice.created_at) == mes_num,
            Invoice.status == 'validated'
        ).count()

        ingresos = db.query(func.sum(Invoice.total)).filter(
            Invoice.company_id == company_id,
            extract('year', Invoice.created_at) == año,
            extract('month', Invoice.created_at) == mes_num,
            Invoice.status == 'validated'
        ).scalar() or 0

        nombres = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic']
        meses.append({
            'mes': nombres[mes_num - 1],
            'facturas': count,
            'ingresos': float(ingresos)
        })

    return {
        'facturas_mes': facturas_mes,
        'ingresos_mes': float(ingresos_mes),
        'meses': meses
    }


@router.get("/")
def get_invoices(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    return db.query(Invoice).filter(
        Invoice.company_id == current_user["company_id"]
    ).order_by(Invoice.created_at.desc()).all()


@router.post("/")
async def create_invoice(
    data: CreateInvoiceSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = Invoice(
        company_id=current_user["company_id"],
        client_id=data.client_id,
        reference_code=f"NUBI-TEMP-{datetime.now().timestamp()}",
        numbering_range_id=data.numbering_range_id,
        document=data.document,
        observation=data.observation,
        payment_method_code=data.payment_method_code,
        subtotal=0,
        tax_amount=0,
        total=0,
        status="draft"
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    invoice.reference_code = build_reference_code(current_user["company_id"], invoice.id)
    db.commit()
    db.refresh(invoice)

    subtotal = sum(item.price * item.quantity * (1 - item.discount_rate / 100) for item in data.items)
    tax_amount = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100) * (float(item.tax_rate) / 100)
        for item in data.items
    )
    total = subtotal + tax_amount
    invoice.subtotal = subtotal
    invoice.tax_amount = tax_amount
    invoice.total = total

    for item in data.items:
        item_total = item.price * item.quantity * (1 - item.discount_rate / 100) * (1 + float(item.tax_rate) / 100)
        db_item = InvoiceItem(
            invoice_id=invoice.id,
            code_reference=item.code_reference,
            name=item.name,
            quantity=item.quantity,
            price=item.price,
            discount=item.discount,
            discount_rate=item.discount_rate,
            tax_rate=float(item.tax_rate),
            unit_measure_id=item.unit_measure_id,
            standard_code_id=item.standard_code_id,
            is_excluded=item.is_excluded,
            tribute_id=item.tribute_id,
            total=item_total,
            product_id=item.product_id
        )
        db.add(db_item)

    db.commit()
    db.refresh(invoice)

    try:
        payload = build_factus_payload(invoice.reference_code, data)
        factus_response = await create_factus_invoice(payload)
        factus_data = factus_response.get("data", {})
        bill = factus_data.get("bill", {})
        invoice.cufe = bill.get("cufe")
        invoice.factus_number = bill.get("number")
        invoice.factus_bill_id = bill.get("id")
        invoice.qr_link = bill.get("qr")
        invoice.public_url = bill.get("public_url")
        invoice.status = "validated"
        from app.models.product import Product
        for item in data.items:
            if item.product_id:
                product = db.query(Product).filter(
                    Product.id == item.product_id,
                    Product.company_id == current_user["company_id"],
                    Product.is_service == False
                ).first()
                if product:
                    product.stock = max(0, product.stock - item.quantity)
        db.commit()
        db.refresh(invoice)
    except Exception as e:
        invoice.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

    return invoice


@router.post("/draft")
async def create_draft(
    data: CreateInvoiceSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = Invoice(
        company_id=current_user["company_id"],
        client_id=data.client_id,
        reference_code=f"NUBI-TEMP-{datetime.now().timestamp()}",
        numbering_range_id=data.numbering_range_id,
        document=data.document,
        observation=data.observation,
        payment_method_code=data.payment_method_code,
        subtotal=0,
        tax_amount=0,
        total=0,
        status="draft"
    )
    db.add(invoice)
    db.commit()
    db.refresh(invoice)

    invoice.reference_code = build_reference_code(current_user["company_id"], invoice.id)
    db.commit()

    subtotal = sum(item.price * item.quantity * (1 - item.discount_rate / 100) for item in data.items)
    tax_amount = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100) * (float(item.tax_rate) / 100)
        for item in data.items
    )
    invoice.subtotal = subtotal
    invoice.tax_amount = tax_amount
    invoice.total = subtotal + tax_amount

    db.query(InvoiceItem).filter(InvoiceItem.invoice_id == invoice.id).delete()
    for item in data.items:
        item_total = item.price * item.quantity * (1 - item.discount_rate / 100) * (1 + float(item.tax_rate) / 100)
        db_item = InvoiceItem(
            invoice_id=invoice.id,
            code_reference=item.code_reference,
            name=item.name,
            quantity=item.quantity,
            price=item.price,
            discount=item.discount,
            discount_rate=item.discount_rate,
            tax_rate=float(item.tax_rate),
            unit_measure_id=item.unit_measure_id,
            standard_code_id=item.standard_code_id,
            is_excluded=item.is_excluded,
            tribute_id=item.tribute_id,
            total=item_total,
            product_id=item.product_id
        )
        db.add(db_item)

    db.commit()
    db.refresh(invoice)
    return invoice


# ── RUTAS DINÁMICAS ───────────────────────────────────────────────────────────

@router.get("/{invoice_id}", response_model=InvoiceResponse)
def get_invoice(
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

    company = db.query(Company).filter(Company.id == invoice.company_id).first()
    invoice.company = company

    return invoice


@router.post("/{invoice_id}/retry")
async def retry_invoice(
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
    if invoice.status not in ["error", "draft"]:
        raise HTTPException(status_code=400, detail="Solo se pueden emitir facturas en borrador o con error")

    items = db.query(InvoiceItem).filter(InvoiceItem.invoice_id == invoice.id).all()
    client = db.query(Client).filter(Client.id == invoice.client_id).first()

    payload = {
        "document": invoice.document or "01",
        "numbering_range_id": invoice.numbering_range_id,
        "reference_code": invoice.reference_code,
        "observation": invoice.observation or "",
        "payment_method_code": invoice.payment_method_code or "10",
        "customer": {
            "identification": client.tax_id or "",
            "dv": "",
            "company": client.name or "",
            "trade_name": client.name or "",
            "names": client.contact_name or client.name or "",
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
                "code_reference": item.code_reference or f"ITEM-{item.id:03d}",
                "name": item.name,
                "quantity": item.quantity,
                "discount": item.discount or 0,
                "discount_rate": item.discount_rate or 0,
                "price": item.price,
                "tax_rate": f"{item.tax_rate:.2f}",
                "unit_measure_id": item.unit_measure_id or 70,
                "standard_code_id": item.standard_code_id or 1,
                "is_excluded": item.is_excluded or 0,
                "tribute_id": item.tribute_id or 1,
                "withholding_taxes": []
            }
            for item in items
        ]
    }

    try:
        factus_response = await create_factus_invoice(payload)
        factus_data = factus_response.get("data", {})
        bill = factus_data.get("bill", {})
        invoice.cufe = bill.get("cufe")
        invoice.factus_number = bill.get("number")
        invoice.factus_bill_id = bill.get("id")
        invoice.qr_link = bill.get("qr")
        invoice.public_url = bill.get("public_url")
        invoice.status = "validated"
        db.commit()
        db.refresh(invoice)
    except Exception as e:
        invoice.status = "error"
        db.commit()
        raise HTTPException(status_code=500, detail=str(e))

    return invoice


@router.put("/draft/{invoice_id}", response_model=InvoiceResponse)
async def update_draft(
    invoice_id: int,
    data: CreateInvoiceSchema,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    invoice = db.query(Invoice).filter(
        Invoice.id == invoice_id,
        Invoice.company_id == current_user["company_id"]
    ).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Factura no encontrada")
    if invoice.status != "draft":
        raise HTTPException(status_code=400, detail="Solo se pueden editar facturas en borrador")

    invoice.client_id = data.client_id
    invoice.numbering_range_id = data.numbering_range_id
    invoice.document = data.document
    invoice.observation = data.observation
    invoice.payment_method_code = data.payment_method_code

    subtotal = sum(item.price * item.quantity * (1 - item.discount_rate / 100) for item in data.items)
    tax_amount = sum(
        item.price * item.quantity * (1 - item.discount_rate / 100) * (float(item.tax_rate) / 100)
        for item in data.items
    )
    invoice.subtotal = subtotal
    invoice.tax_amount = tax_amount
    invoice.total = subtotal + tax_amount

    db.query(InvoiceItem).filter(InvoiceItem.invoice_id == invoice.id).delete()
    for item in data.items:
        item_total = item.price * item.quantity * (1 - item.discount_rate / 100) * (1 + float(item.tax_rate) / 100)
        db_item = InvoiceItem(
            invoice_id=invoice.id,
            code_reference=item.code_reference,
            name=item.name,
            quantity=item.quantity,
            price=item.price,
            discount=item.discount,
            discount_rate=item.discount_rate,
            tax_rate=float(item.tax_rate),
            unit_measure_id=item.unit_measure_id,
            standard_code_id=item.standard_code_id,
            is_excluded=item.is_excluded,
            tribute_id=item.tribute_id,
            total=item_total,
            product_id=item.product_id
        )
        db.add(db_item)

    db.commit()
    db.refresh(invoice)
    return invoice


@router.get("/xml/{invoice_id}")
async def download_xml(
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
    if not invoice.factus_number:
        raise HTTPException(status_code=400, detail="La factura no tiene número DIAN asignado")

    try:
        import httpx
        from app.core.config import settings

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
                f"{settings.FACTUS_BASE_URL}/v1/bills/download-xml/{invoice.factus_number}",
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


@router.post("/send-email/{invoice_id}")
async def send_email_invoice(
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
    if not invoice.factus_number:
        raise HTTPException(status_code=400, detail="La factura no tiene número DIAN asignado")
    if invoice.status != "validated":
        raise HTTPException(status_code=400, detail="Solo se pueden enviar facturas validadas")

    client = db.query(Client).filter(Client.id == invoice.client_id).first()
    if not client or not client.email:
        raise HTTPException(status_code=400, detail="El cliente no tiene email registrado")

    try:
        import httpx
        from app.core.config import settings

        async with httpx.AsyncClient() as client_http:
            token_res = await client_http.post(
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

            res = await client_http.post(
                f"{settings.FACTUS_BASE_URL}/v1/bills/send-email/{invoice.factus_number}",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json"
                },
                json={"email": client.email}
            )
            data = res.json()

            if data.get("status") != "OK":
                errors = data.get("data", {}).get("errors", {})
                error_messages = []
                for field_errors in errors.values():
                    error_messages.extend(field_errors)
                detail = ' '.join(error_messages) if error_messages else data.get("message", "Error al enviar el correo")
                raise HTTPException(status_code=400, detail=detail)

        return {"message": f"Correo enviado correctamente a {client.email}"}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))