from pydantic_settings import BaseSettings
import os


class Settings(BaseSettings):
    APP_NAME: str = "Synthetic Identity Fraud Detection System"
    DATABASE_URL: str = "sqlite:///./fraud_detection.db"
    SECRET_KEY: str = "change-this-in-production-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    FERNET_KEY: str = ""

    model_config = {"env_file": ".env"}


settings = Settings()
