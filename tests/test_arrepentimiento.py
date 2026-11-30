from app.models import Pedido
from tests.ayudantes import crear_pedido_helper, crear_usuario_helper


def test_arrepentimiento_sin_sesion_devuelve_codigo(client, db_session, producto):
    user = crear_usuario_helper(db_session, email="comprador@frutimix.com")
    pedido = crear_pedido_helper(db_session, usuario_id=user.id, producto_id=producto.id, cantidad=2)

    # Llamada sin header Authorization
    response = client.post("/arrepentimiento", json={"pedido_id": pedido.id})
    assert response.status_code == 201
    data = response.json()
    assert "codigo" in data
    assert data["codigo"].startswith("ARR-")

    # Verificar que el pedido fue cancelado y se restituyó el stock
    db_session.refresh(pedido)
    assert pedido.estado == "cancelado"


def test_arrepentimiento_pedido_inexistente_no_revela_inexistencia(client):
    # Pedido inexistente debe devolver 201 y código registral sin revelar 404
    response = client.post("/arrepentimiento", json={"pedido_id": 999999})
    assert response.status_code == 201
    data = response.json()
    assert "codigo" in data
    assert data["codigo"].startswith("ARR-")


def test_arrepentimiento_solicitud_sin_cuerpo(client):
    response = client.post("/arrepentimiento", json={})
    assert response.status_code == 201
    data = response.json()
    assert "codigo" in data
    assert data["codigo"].startswith("ARR-")
