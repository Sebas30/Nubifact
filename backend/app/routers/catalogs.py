from fastapi import APIRouter, HTTPException
import asyncio
from app.services import factus

router = APIRouter()

# Catálogos estáticos como fallback en caso de error con Factus
STATIC_PAYMENT_METHODS = [
    {"code": "10", "name": "Efectivo"},
    {"code": "42", "name": "Transferencia bancaria"},
    {"code": "20", "name": "Cheque"},
    {"code": "48", "name": "Tarjeta crédito"},
    {"code": "49", "name": "Tarjeta débito"},
]

STATIC_TAX_RATES = [
    {"value": "0.00", "label": "0%"},
    {"value": "5.00", "label": "5%"},
    {"value": "19.00", "label": "19%"},
]

STATIC_LEGAL_ORGANIZATIONS = [
    {"id": 1, "name": "Persona jurídica"},
    {"id": 2, "name": "Persona natural"},
]

# Simple in-memory cache
_cache = {}

@router.get("/")
async def get_catalogs():
    """
    Retorna todos los catálogos del sistema obteniéndolos de la API de Factus v1.
    Si hay algún error, utiliza los catálogos por defecto.
    Se utiliza una caché en memoria para no saturar la API de Factus en cada recarga.
    """
    if "catalogs" in _cache:
        return _cache["catalogs"]

    payment_methods = STATIC_PAYMENT_METHODS
    tax_rates = STATIC_TAX_RATES
    legal_orgs = STATIC_LEGAL_ORGANIZATIONS

    try:
        # Peticiones en paralelo a la API de Factus
        pm_task = factus.get_payment_methods()
        lo_task = factus.get_legal_organizations()
        # Los tributos usualmente están en get_tributes(), pero por simplicidad
        # dejaremos los tax rates estáticos ya que los porcentajes fijos de IVA rara vez cambian.
        # Si se quisieran traer los tributos: tr_task = factus.get_tributes()

        pm_res, lo_res = await asyncio.gather(pm_task, lo_task, return_exceptions=True)

        if not isinstance(pm_res, Exception) and "data" in pm_res:
            payment_methods = pm_res["data"]

        if not isinstance(lo_res, Exception) and "data" in lo_res:
            legal_orgs = lo_res["data"]

    except Exception as e:
        print(f"Error fetching catalogs from Factus: {e}")

    result = {
        "payment_methods": payment_methods,
        "tax_rates": tax_rates,
        "legal_organizations": legal_orgs
    }

    _cache["catalogs"] = result
    return result
