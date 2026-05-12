"""
Schemas Pydantic para validação de entrada e serialização de saída.

Seguem o padrão:
  <Entidade>Base   — campos comuns
  <Entidade>Create — payload de criação
  <Entidade>Update — payload de atualização parcial (todos opcionais)
  <Entidade>Response — resposta serializada (inclui id e relações)
"""

from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, model_validator


# ---------------------------------------------------------------------------
# Location
# ---------------------------------------------------------------------------

class LocationBase(BaseModel):
    name: str
    address: Optional[str] = None


class LocationCreate(LocationBase):
    pass


class LocationUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None


class LocationResponse(LocationBase):
    id: int

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Room
# ---------------------------------------------------------------------------

class RoomBase(BaseModel):
    name: str
    capacity: Optional[int] = None
    location_id: int


class RoomCreate(RoomBase):
    pass


class RoomUpdate(BaseModel):
    name: Optional[str] = None
    capacity: Optional[int] = None
    location_id: Optional[int] = None


class RoomResponse(RoomBase):
    id: int
    location: LocationResponse

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Reservation
# ---------------------------------------------------------------------------

class ReservationBase(BaseModel):
    room_id: int
    responsible: str
    start_time: datetime
    end_time: datetime
    description: Optional[str] = None
    coffee: bool = False
    coffee_people_count: Optional[int] = None

    @model_validator(mode="after")
    def validate_times(self) -> "ReservationBase":
        """Horário de fim deve ser posterior ao de início."""
        if self.end_time <= self.start_time:
            raise ValueError("end_time deve ser posterior a start_time.")
        return self

    @model_validator(mode="after")
    def validate_coffee(self) -> "ReservationBase":
        """Se café marcado, quantidade de pessoas é obrigatória."""
        if self.coffee and (self.coffee_people_count is None or self.coffee_people_count < 1):
            raise ValueError("coffee_people_count é obrigatório quando coffee=true.")
        return self


class ReservationCreate(ReservationBase):
    pass


class ReservationUpdate(BaseModel):
    room_id: Optional[int] = None
    responsible: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    description: Optional[str] = None
    coffee: Optional[bool] = None
    coffee_people_count: Optional[int] = None


class ReservationResponse(ReservationBase):
    id: int
    created_by_user_id: int
    created_at: datetime
    room: RoomResponse

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Bulk operations
# ---------------------------------------------------------------------------

class BulkDeleteRequest(BaseModel):
    """Lista de IDs de reservas a serem removidas em lote."""
    ids: List[int]
