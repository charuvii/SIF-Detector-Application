from pydantic import BaseModel


class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "viewer"


class UserLogin(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    username: str


class UserProfile(BaseModel):
    id: int
    username: str
    role: str
    accessible_fields: list[str]

    model_config = {"from_attributes": True}
