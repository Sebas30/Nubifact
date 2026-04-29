from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.database import Base, engine
from app.routers import auth
from app.routers import clients
from app.routers import invoices
from app.routers import products
from app.routers import profile
from app.routers import payments
from app.routers import credit_notes
from app.routers import subscriptions
from app.routers import admin as admin_router
from app.routers import users
from app.routers import support_documents
from app.routers import adjustment_notes
from app.routers import catalogs

# Importar modelos para que SQLAlchemy los registre y cree las tablas
from app.models import invoice, payment, payment_gateway, credit_note, subscription, admin_user, support_document, adjustment_note # noqa

from fastapi.staticfiles import StaticFiles
import os


Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Nubifact API",
    description="SaaS for business management and electronic invoicing",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("uploads/logos", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router, prefix="/api/auth", tags=["Authentication"])
app.include_router(clients.router, prefix="/api/clients", tags=["Clients"])
app.include_router(invoices.router, prefix="/api/invoices", tags=["Invoices"])
app.include_router(products.router, prefix="/api/products", tags=["products"])
app.include_router(profile.router, prefix="/api/profile", tags=["profile"])
app.include_router(payments.router, prefix="/api/payments", tags=["Payments"])
app.include_router(credit_notes.router, prefix="/api/credit-notes", tags=["credit-notes"])
app.include_router(subscriptions.router, prefix="/api/subscriptions", tags=["subscriptions"])
app.include_router(admin_router.router, prefix="/api/admin", tags=["admin"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(support_documents.router, prefix="/api/support-documents", tags=["support-documents"])
app.include_router(adjustment_notes.router, prefix="/api/adjustment-notes", tags=["adjustment-notes"])
app.include_router(catalogs.router, prefix="/api/catalogs", tags=["catalogs"])

@app.get("/")
def root():
    return {"message": "Welcome to Nubifact API", "version": "1.0.0"}