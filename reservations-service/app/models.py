"""
Modelos SQLAlchemy que mapeiam as tabelas do banco de dados.

Entidades:
- Location  — local / filial da empresa
- Room      — sala pertencente a um local
- Reservation — reserva de uma sala em um período
"""

from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.database import Base


class Location(Base):
    """Filial / local onde as salas estão fisicamente disponíveis."""

    __tablename__ = "locations"

    id      = Column(Integer, primary_key=True, index=True)
    name    = Column(String(120), nullable=False, unique=True)
    address = Column(String(255), nullable=True)

    # Uma filial pode ter N salas
    rooms = relationship("Room", back_populates="location", cascade="all, delete-orphan")


class Room(Base):
    """Sala de reunião associada a uma filial."""

    __tablename__ = "rooms"

    id          = Column(Integer, primary_key=True, index=True)
    name        = Column(String(120), nullable=False)
    capacity    = Column(Integer, nullable=True)
    location_id = Column(Integer, ForeignKey("locations.id"), nullable=False)

    location     = relationship("Location", back_populates="rooms")
    reservations = relationship("Reservation", back_populates="room", cascade="all, delete-orphan")


class Reservation(Base):
    """Reserva de uma sala em um intervalo de tempo."""

    __tablename__ = "reservations"

    id                  = Column(Integer, primary_key=True, index=True)
    room_id             = Column(Integer, ForeignKey("rooms.id"), nullable=False)
    responsible         = Column(String(150), nullable=False)
    start_time          = Column(DateTime, nullable=False)
    end_time            = Column(DateTime, nullable=False)
    description         = Column(Text, nullable=True)
    coffee              = Column(Boolean, default=False, nullable=False)
    coffee_people_count = Column(Integer, nullable=True)
    # ID do usuário autenticado — extraído do JWT, sem FK para o banco de auth
    created_by_user_id  = Column(Integer, nullable=False)
    created_at          = Column(DateTime, default=datetime.utcnow)

    room = relationship("Room", back_populates="reservations")
