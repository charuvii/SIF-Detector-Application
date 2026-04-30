from sqlalchemy import Column, Integer, String, JSON, DateTime
from sqlalchemy.sql import func

from ..database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(100), unique=True, nullable=False, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(50), nullable=False, default="viewer")
    attributes = Column(JSON, default=dict)
    created_at = Column(DateTime, server_default=func.now())
