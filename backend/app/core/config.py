from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str
    SECRET_KEY: str
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    FACTUS_BASE_URL: str
    FACTUS_EMAIL: str
    FACTUS_PASSWORD: str
    FACTUS_CLIENT_ID: str
    FACTUS_CLIENT_SECRET: str

    # Wompi por empresa (para pagos a clientes)
    WOMPI_PUBLIC_KEY: str = ""
    WOMPI_PRIVATE_KEY: str = ""
    WOMPI_EVENTS_KEY: str = ""
    WOMPI_INTEGRITY_KEY: str = ""

    # Wompi Nubifact (para cobrar suscripciones)
    NUBIFACT_WOMPI_PUBLIC_KEY: str = ""
    NUBIFACT_WOMPI_PRIVATE_KEY: str = ""
    NUBIFACT_WOMPI_EVENTS_KEY: str = ""
    NUBIFACT_WOMPI_INTEGRITY_KEY: str = ""

    # Precios Nubifact (neto que recibe Nubifact)
    PRICE_MONTHLY_NET: float = 79000.0
    PRICE_ANNUAL_NET: float = 750000.0

    class Config:
        env_file = ".env"

settings = Settings()