"""
Endpoints CRUD de reservas de salas.

Regras de negócio:
- Todas as rotas exigem autenticação JWT.
- Ao criar ou editar uma reserva, o serviço verifica conflito de horário
  (mesma sala, intervalos sobrepostos). Se houver conflito, retorna 409.
- Exclusão em lote (bônus): DELETE /bulk com lista de IDs no body.
"""

from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.auth import get_current_user
from app.database import get_db
from app.models import Reservation, Room
from app.schemas import BulkDeleteRequest, ReservationCreate, ReservationResponse, ReservationUpdate

router = APIRouter()


def _check_conflict(
    db: Session,
    room_id: int,
    start_time,
    end_time,
    exclude_id: int | None = None,
) -> Reservation | None:
    """
    Verifica se existe reserva na mesma sala com horário conflitante.

    Um conflito ocorre quando:
        existing.start_time < new.end_time  AND  existing.end_time > new.start_time
    """
    query = db.query(Reservation).filter(
        Reservation.room_id == room_id,
        Reservation.start_time < end_time,
        Reservation.end_time   > start_time,
    )
    if exclude_id is not None:
        query = query.filter(Reservation.id != exclude_id)
    return query.first()


@router.get("/", response_model=List[ReservationResponse])
def list_reservations(
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Lista todas as reservas ordenadas por data de início."""
    return db.query(Reservation).order_by(Reservation.start_time).all()


@router.get("/{reservation_id}", response_model=ReservationResponse)
def get_reservation(
    reservation_id: int,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Retorna uma reserva pelo ID."""
    reservation = db.query(Reservation).filter(Reservation.id == reservation_id).first()
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reserva não encontrada.")
    return reservation


@router.post("/", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
def create_reservation(
    data: ReservationCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """
    Cadastra nova reserva.

    Valida:
    - Sala existe
    - Sem conflito de horário na mesma sala
    """
    if not db.query(Room).filter(Room.id == data.room_id).first():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sala não encontrada.")

    conflict = _check_conflict(db, data.room_id, data.start_time, data.end_time)
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Conflito de horário com a reserva #{conflict.id} "
                f"({conflict.start_time.strftime('%d/%m/%Y %H:%M')} — "
                f"{conflict.end_time.strftime('%d/%m/%Y %H:%M')})."
            ),
        )

    # O user_id é extraído do claim "sub" do JWT (string → int)
    user_id = int(current_user.get("sub", 0))

    reservation = Reservation(
        **data.model_dump(),
        created_by_user_id=user_id,
    )
    db.add(reservation)
    db.commit()
    db.refresh(reservation)
    return reservation


@router.put("/{reservation_id}", response_model=ReservationResponse)
def update_reservation(
    reservation_id: int,
    data: ReservationUpdate,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """
    Atualiza uma reserva existente.

    Valida conflito de horário considerando os novos valores,
    excluindo a própria reserva da verificação.
    """
    reservation = db.query(Reservation).filter(Reservation.id == reservation_id).first()
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reserva não encontrada.")

    # Aplica apenas os campos enviados (PATCH semântico via PUT)
    updates = data.model_dump(exclude_unset=True)
    for field, value in updates.items():
        setattr(reservation, field, value)

    # Revalida conflito com os dados atualizados
    conflict = _check_conflict(
        db,
        reservation.room_id,
        reservation.start_time,
        reservation.end_time,
        exclude_id=reservation_id,
    )
    if conflict:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Conflito de horário com a reserva #{conflict.id} "
                f"({conflict.start_time.strftime('%d/%m/%Y %H:%M')} — "
                f"{conflict.end_time.strftime('%d/%m/%Y %H:%M')})."
            ),
        )

    db.commit()
    db.refresh(reservation)
    return reservation


@router.delete("/bulk", status_code=status.HTTP_200_OK)
def bulk_delete_reservations(
    data: BulkDeleteRequest,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """
    (Bônus) Exclusão em lote: remove todas as reservas cujos IDs estão na lista.
    Retorna a contagem de registros removidos.
    """
    deleted = (
        db.query(Reservation)
        .filter(Reservation.id.in_(data.ids))
        .delete(synchronize_session=False)
    )
    db.commit()
    return {"deleted": deleted}


@router.delete("/{reservation_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_reservation(
    reservation_id: int,
    db: Session = Depends(get_db),
    _current_user: dict = Depends(get_current_user),
):
    """Remove uma reserva pelo ID."""
    reservation = db.query(Reservation).filter(Reservation.id == reservation_id).first()
    if not reservation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Reserva não encontrada.")

    db.delete(reservation)
    db.commit()
