import os
os.environ["TESTING"] = "1"

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from starlette.testclient import TestClient

import app.models  # Importar modelos explícitamente
from app.database import Base, get_db
from app.models import Usuario, Producto
from app.core.security import obtener_password_hash, crear_token_acceso
from app.main import app

# SQLite en memoria con StaticPool
SQLALCHEMY_DATABASE_URL = "sqlite:///:memory:"

engine_test = create_engine(
    SQLALCHEMY_DATABASE_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)


@pytest.fixture(scope="function")
def db_session():
    Base.metadata.create_all(bind=engine_test)
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine_test)


@pytest.fixture(scope="function")
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def cliente(db_session):
    user = Usuario(
        nombre="Usuario Cliente",
        email="cliente@frutimix.com",
        password_hash=obtener_password_hash("password123"),
        rol="cliente",
        activo=True,
        acepto_tratamiento=True,
    )
    db_session.add(user)
    db_session.commit()
    db_session.refresh(user)

    token = crear_token_acceso(data={"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="function")
def admin(db_session):
    admin_user = Usuario(
        nombre="Usuario Admin",
        email="admin@frutimix.com",
        password_hash=obtener_password_hash("admin1234"),
        rol="admin",
        activo=True,
        acepto_tratamiento=True,
    )
    db_session.add(admin_user)
    db_session.commit()
    db_session.refresh(admin_user)

    token = crear_token_acceso(data={"sub": str(admin_user.id)})
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="function")
def producto(db_session):
    prod = Producto(
        nombre="Jugo Detox Verde",
        precio_final=1700.0,
        cuotas_cantidad=3,
        cuotas_valor=566.67,
        garantia_meses=6,
        stock=10,
        imagen_url="/demo/detox.jpg",
    )
    db_session.add(prod)
    db_session.commit()
    db_session.refresh(prod)
    return prod
