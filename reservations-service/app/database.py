"""
Configuração do banco de dados via SQLAlchemy.

A URL de conexão é lida da variável de ambiente DATABASE_URL.
Por padrão usa SQLite com um arquivo local (reservations.db).
"""

import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./reservations.db")

# connect_args necessário apenas para SQLite (suporte a múltiplas threads)
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    """
    Dependency de sessão do banco — injetada nos endpoints via FastAPI Depends().
    Garante que a sessão seja fechada após cada requisição.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
