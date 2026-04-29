from pydantic import BaseModel

class CreateSubscriptionSchema(BaseModel):
    plan: str  # monthly | annual
