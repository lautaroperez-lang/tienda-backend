# Re-export de app.database para compatibilidad con app.db.database
from app.database import (
    SQLALCHEMY_DATABASE_URL,
    engine,
    SessionLocal,
    Base,
    get_db,
)

__all__ = [
    "SQLALCHEMY_DATABASE_URL",
    "engine",
    "SessionLocal",
    "Base",
    "get_db",
]
