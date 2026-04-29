from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.product import Product

router = APIRouter()


from app.schemas.product import ProductCreate, ProductUpdate, ProductResponse


@router.get("/", response_model=List[ProductResponse])
def get_products(
    search: str = Query(default=""),
    category: str = Query(default=""),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    query = db.query(Product).filter(
        Product.company_id == current_user["company_id"],
        Product.is_active == True
    )
    if search:
        query = query.filter(
            Product.name.ilike(f"%{search}%") |
            Product.code.ilike(f"%{search}%")
        )
    if category:
        query = query.filter(Product.category == category)
    return query.order_by(Product.created_at.desc()).all()


@router.post("/", response_model=ProductResponse)
def create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    product = Product(
        company_id=current_user["company_id"],
        **data.model_dump()
    )
    db.add(product)
    db.commit()
    db.refresh(product)
    return product


@router.get("/categories")
def get_categories(
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    results = db.query(Product.category).filter(
        Product.company_id == current_user["company_id"],
        Product.category != None,
        Product.category != ""
    ).distinct().all()
    return [r[0] for r in results]


@router.get("/{product_id}", response_model=ProductResponse)
def get_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.company_id == current_user["company_id"]
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    return product


@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.company_id == current_user["company_id"]
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(product, key, value)
    db.commit()
    db.refresh(product)
    return product


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.company_id == current_user["company_id"]
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    product.is_active = False
    db.commit()
    return {"message": "Producto eliminado"}

@router.patch("/{product_id}/stock")
def update_stock(
    product_id: int,
    quantity: float,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user)
):
    product = db.query(Product).filter(
        Product.id == product_id,
        Product.company_id == current_user["company_id"]
    ).first()
    if not product:
        raise HTTPException(status_code=404, detail="Producto no encontrado")
    product.stock = max(0, product.stock - quantity)
    db.commit()
    db.refresh(product)
    return product