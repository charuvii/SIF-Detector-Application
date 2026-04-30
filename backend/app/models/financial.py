from sqlalchemy import (
    Column, Integer, String, Float, Boolean, DateTime, ForeignKey, UniqueConstraint,
)
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship

from ..database import Base


class Client(Base):
    __tablename__ = "clients"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String(64), unique=True, nullable=False, index=True)
    name = Column(String(200), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    edges = relationship("ClientCardEdge", back_populates="client")


class Card(Base):
    __tablename__ = "cards"

    id = Column(Integer, primary_key=True, index=True)
    card_number_encrypted = Column(String(500), nullable=False)
    card_number_token = Column(String(64), unique=True, nullable=False, index=True)
    card_type = Column(String(20), nullable=False)
    card_brand = Column(String(30), nullable=False)
    credit_limit = Column(Float, nullable=False)
    dark_web_exposure = Column(Boolean, default=False)
    created_at = Column(DateTime, server_default=func.now())

    edges = relationship("ClientCardEdge", back_populates="card")


class ClientCardEdge(Base):
    __tablename__ = "client_card_edges"

    id = Column(Integer, primary_key=True, index=True)
    client_id = Column(String(64), ForeignKey("clients.client_id"), nullable=False, index=True)
    card_token = Column(String(64), ForeignKey("cards.card_number_token"), nullable=False, index=True)
    observation_date = Column(DateTime, server_default=func.now())

    __table_args__ = (
        UniqueConstraint("client_id", "card_token", name="uq_client_card"),
    )

    client = relationship("Client", back_populates="edges")
    card = relationship("Card", back_populates="edges")
