from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
from app.core.database import get_db
from app.core.deps import get_current_user
from app.models.client import Client

router = APIRouter()

from app.schemas.client import ClientSchema, ClientResponse

@router.get("/", response_model=List[ClientResponse])
def get_clients(db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    return db.query(Client).filter(
        Client.company_id == current_user["company_id"],
        Client.is_active == True
    ).all()

@router.post("/", response_model=ClientResponse)
def create_client(data: ClientSchema, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    client = Client(**data.model_dump(), company_id=current_user["company_id"])
    db.add(client)
    db.commit()
    db.refresh(client)
    return client

@router.get("/{client_id}", response_model=ClientResponse)
def get_client(client_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.company_id == current_user["company_id"]
    ).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client

@router.put("/{client_id}", response_model=ClientResponse)
def update_client(client_id: int, data: ClientSchema, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.company_id == current_user["company_id"]
    ).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    for key, value in data.model_dump().items():
        setattr(client, key, value)
    db.commit()
    db.refresh(client)
    return client

@router.delete("/{client_id}")
def delete_client(client_id: int, db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)):
    client = db.query(Client).filter(
        Client.id == client_id,
        Client.company_id == current_user["company_id"]
    ).first()
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    client.is_active = False
    db.commit()
    return {"message": "Client deleted successfully"}