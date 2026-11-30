from app.models import Pedido


def test_compra_exitosa_descuenta_stock_y_congela_precio(client, cliente, producto, db_session):
    stock_inicial = producto.stock
    precio_original = producto.precio_final
    cantidad_comprar = 3

    payload = {
        "items": [
            {"producto_id": producto.id, "cantidad": cantidad_comprar}
        ]
    }

    response = client.post("/pedidos/", json=payload, headers=cliente)
    assert response.status_code == 201
    data = response.json()

    # Total congelado
    esperado = float(precio_original) * cantidad_comprar
    assert float(data["total"]) == esperado
    assert len(data["items"]) == 1
    assert float(data["items"][0]["precio_unitario"]) == float(precio_original)

    # Verificar descuento de stock en base de datos
    db_session.refresh(producto)
    assert producto.stock == stock_inicial - cantidad_comprar


def test_compra_sin_stock_devuelve_409_y_hace_rollback(client, cliente, producto, db_session):
    stock_inicial = producto.stock

    # Intentar comprar más de lo disponible
    payload = {
        "items": [
            {"producto_id": producto.id, "cantidad": stock_inicial + 5}
        ]
    }

    response = client.post("/pedidos/", json=payload, headers=cliente)
    assert response.status_code == 409
    assert "Sin stock" in response.json().get("detail", "")

    # Verificar que el stock no fue modificado
    db_session.refresh(producto)
    assert producto.stock == stock_inicial

    # Verificar que no se creó ningún pedido
    total_pedidos = db_session.query(Pedido).count()
    assert total_pedidos == 0


def test_consulta_mis_pedidos_autenticado(client, cliente, producto):
    # Crear un pedido
    client.post(
        "/pedidos/",
        json={"items": [{"producto_id": producto.id, "cantidad": 1}]},
        headers=cliente,
    )

    response = client.get("/pedidos/mios", headers=cliente)
    assert response.status_code == 200
    pedidos = response.json()
    assert isinstance(pedidos, list)
    assert len(pedidos) >= 1
