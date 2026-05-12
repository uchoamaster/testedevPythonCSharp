"""
Ponto de entrada do Reservations Service — FastAPI.

Responsabilidades:
- Registrar middlewares (CORS)
- Criar tabelas do banco na inicialização
- Incluir os routers de locais, salas e reservas
- Popular dados iniciais de demonstração (seed)
"""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, SessionLocal, engine
from app.models import Location, Reservation, Room
from app.routers import locations, reservations, rooms


def _seed_initial_data() -> None:
    """
    Popula o banco com locais e salas de demonstração caso esteja vazio.
    Facilita o primeiro uso sem necessidade de criar dados manualmente via API.
    """
    db = SessionLocal()
    try:
        if db.query(Location).count() > 0:
            return  # já possui dados, nada a fazer

        loc1 = Location(name="Sede Principal", address="Rua Banana, 123 — São Paulo/SP")
        loc2 = Location(name="Filial Norte",   address="Av. das Palmeiras, 456 — São Paulo/SP")
        db.add_all([loc1, loc2])
        db.flush()  # gera os IDs antes de criar as salas

        db.add_all([
            Room(name="Sala Banana",      capacity=10, location_id=loc1.id),
            Room(name="Sala Laranja",     capacity=6,  location_id=loc1.id),
            Room(name="Sala Conferência", capacity=20, location_id=loc2.id),
            Room(name="Sala Executiva",   capacity=4,  location_id=loc2.id),
        ])
        db.commit()
    finally:
        db.close()


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Gerencia o ciclo de vida da aplicação (startup / shutdown)."""
    # Startup: cria tabelas e semeia dados iniciais
    Base.metadata.create_all(bind=engine)
    _seed_initial_data()
    yield
    # Shutdown: nenhuma ação necessária para SQLite


app = FastAPI(
    title="Banana Ltda. — Reservations Service",
    version="1.0.0",
    description=(
        "Microsserviço Python responsável pelo CRUD de reservas de salas. "
        "Todas as rotas são protegidas por JWT emitido pelo Auth Service (C#)."
    ),
    lifespan=lifespan,
)

# ---------------------------------------------------------------------------
# CORS — permite o front-end React consumir a API
# Restrinja allow_origins em produção.
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
app.include_router(locations.router,    prefix="/api/locations",    tags=["Locais"])
app.include_router(rooms.router,        prefix="/api/rooms",        tags=["Salas"])
app.include_router(reservations.router, prefix="/api/reservations", tags=["Reservas"])


@app.get("/health", tags=["Health"])
def health_check():
    """Endpoint de saúde para verificação de disponibilidade."""
    return {"status": "ok", "service": "reservations-service"}
