import httpx
from fastapi import HTTPException
from app.core.config import settings

async def get_factus_token() -> str:
    async with httpx.AsyncClient() as client:
        res = await client.post(
            f"{settings.FACTUS_BASE_URL}/oauth/token",
            data={
                "grant_type": "password",
                "client_id": settings.FACTUS_CLIENT_ID,
                "client_secret": settings.FACTUS_CLIENT_SECRET,
                "username": settings.FACTUS_EMAIL,
                "password": settings.FACTUS_PASSWORD,
            }
        )
        if res.status_code != 200:
            raise HTTPException(status_code=500, detail="Error autenticando con Factus")
        return res.json()["access_token"]


async def factus_get(endpoint: str) -> dict:
    token = await get_factus_token()
    async with httpx.AsyncClient() as client:
        res = await client.get(
            f"{settings.FACTUS_BASE_URL}{endpoint}",
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/json"
            }
        )
        if res.status_code != 200:
            raise HTTPException(status_code=500, detail=f"Error Factus: {res.text}")
        return res.json()


async def create_factus_invoice(payload: dict) -> dict:
    token = await get_factus_token()
    async with httpx.AsyncClient() as client:
        res = await client.post(
            f"{settings.FACTUS_BASE_URL}/v1/bills/validate",
            json=payload,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                "Accept": "application/json"
            }
        )
        if res.status_code not in [200, 201]:
            raise HTTPException(
                status_code=500,
                detail=f"Factus error {res.status_code}: {res.text}"
            )
        return res.json()


async def get_numbering_ranges() -> dict:
    return await factus_get("/v1/numbering-ranges")


async def get_municipalities(name: str = "") -> dict:
    return await factus_get(f"/v1/municipalities?name={name}")


async def get_tributes(name: str = "") -> dict:
    return await factus_get(f"/v1/tributes/products?name={name}")


async def get_measurement_units(name: str = "") -> dict:
    return await factus_get(f"/v1/measurement-units?name={name}")


async def get_countries(name: str = "") -> dict:
    return await factus_get(f"/v1/countries?name={name}")

async def get_payment_methods() -> dict:
    return await factus_get("/v1/payment-methods")

async def get_legal_organizations() -> dict:
    return await factus_get("/v1/legal-organizations")

async def create_factus_adjustment_note(payload: dict) -> dict:
    token = await get_factus_token()
    async with httpx.AsyncClient() as client:
        res = await client.post(
            f"{settings.FACTUS_BASE_URL}/v1/adjustment-notes/validate",
            json=payload,
            headers={
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json",
                "Accept": "application/json"
            }
        )
        if res.status_code not in [200, 201]:
            raise HTTPException(
                status_code=500,
                detail=f"Factus error {res.status_code}: {res.text}"
            )
        return res.json()
