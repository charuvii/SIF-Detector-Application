from pydantic import BaseModel
from datetime import datetime


class DecryptResponse(BaseModel):
    card_token: str
    card_number: str
    access_granted: bool
    message: str


class CardViewResponse(BaseModel):
    card_token: str
    card_number_display: str
    card_type: str
    card_brand: str
    credit_limit: float | None
    dark_web_exposure: bool | None
    access_level: str


class AuditLogEntry(BaseModel):
    id: int
    username: str
    user_role: str
    resource_type: str
    resource_id: str
    action: str
    policy_result: bool
    timestamp: datetime

    model_config = {"from_attributes": True}
