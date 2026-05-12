"""
Endpoints para gerenciamento de salas de reunião.

Todas as rotas exigem autenticação JWT.
"""

from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Location, Room
from app.schemas import RoomCreate, RoomResponse, RoomUpdate

router = APIRouter()


@router.get("/", response_model=List[RoomResponse])
def list_rooms(
    location_id: Optional[int] = Query(default=None, description="Filtrar por local"),
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Retorna todas as salas. Pode ser filtrado por local."""
    query = db.query(Room)
    if location_id is not None:
        query = query.filter(Room.location_id == location_id)
    return query.order_by(Room.name).all()


@router.get("/{room_id}", response_model=RoomResponse)
def get_room(
    room_id: int,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Retorna uma sala pelo ID."""
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sala não encontrada.")
    return room


@router.post("/", response_model=RoomResponse, status_code=status.HTTP_201_CREATED)
def create_room(
    data: RoomCreate,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Cadastra uma nova sala associada a um local."""
    if not db.query(Location).filter(Location.id == data.location_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Local não encontrado.")

    room = Room(**data.model_dump())
    db.add(room)
    db.commit()
    db.refresh(room)
    return room


@router.put("/{room_id}", response_model=RoomResponse)
def update_room(
    room_id: int,
    data: RoomUpdate,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Atualiza os dados de uma sala."""
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sala não encontrada.")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(room, field, value)

    db.commit()
    db.refresh(room)
    return room


@router.delete("/{room_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_room(
    room_id: int,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Remove uma sala e todas as suas reservas em cascata."""
    room = db.query(Room).filter(Room.id == room_id).first()
    if not room:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sala não encontrada.")

    db.delete(room)
    db.commit()
