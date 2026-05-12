"""
Endpoints para gerenciamento de locais / filiais.

Todas as rotas exigem autenticação JWT.
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Location
from app.schemas import LocationCreate, LocationResponse, LocationUpdate

router = APIRouter()


@router.get("/", response_model=List[LocationResponse])
def list_locations(
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Retorna todos os locais cadastrados."""
    return db.query(Location).order_by(Location.name).all()


@router.get("/{location_id}", response_model=LocationResponse)
def get_location(
    location_id: int,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Retorna um local pelo ID."""
    location = db.query(Location).filter(Location.id == location_id).first()
    if not location:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Local não encontrado.")
    return location


@router.post("/", response_model=LocationResponse, status_code=status.HTTP_201_CREATED)
def create_location(
    data: LocationCreate,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Cadastra um novo local."""
    if db.query(Location).filter(Location.name == data.name).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Já existe um local com este nome.")

    location = Location(**data.model_dump())
    db.add(location)
    db.commit()
    db.refresh(location)
    return location


@router.put("/{location_id}", response_model=LocationResponse)
def update_location(
    location_id: int,
    data: LocationUpdate,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Atualiza os dados de um local."""
    location = db.query(Location).filter(Location.id == location_id).first()
    if not location:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Local não encontrado.")

    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(location, field, value)

    db.commit()
    db.refresh(location)
    return location


@router.delete("/{location_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_location(
    location_id: int,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Remove um local e todas as suas salas/reservas em cascata."""
    location = db.query(Location).filter(Location.id == location_id).first()
    if not location:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Local não encontrado.")

    db.delete(location)
    db.commit()
