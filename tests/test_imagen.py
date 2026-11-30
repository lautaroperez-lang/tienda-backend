def test_subida_sin_token_devuelve_401(client, producto):
    falso_png = b"\x89PNG\r\n\x1a\n" + b"contenido de prueba"
    response = client.post(
        f"/productos/{producto.id}/imagen",
        files={"archivo": ("jugo.png", falso_png, "image/png")},
    )
    assert response.status_code == 401


def test_subida_como_cliente_devuelve_403(client, cliente, producto):
    falso_png = b"\x89PNG\r\n\x1a\n" + b"contenido de prueba"
    response = client.post(
        f"/productos/{producto.id}/imagen",
        files={"archivo": ("jugo.png", falso_png, "image/png")},
        headers=cliente,
    )
    assert response.status_code == 403
    assert "permisos de administrador" in response.json().get("detail", "").lower()


def test_subida_archivo_trampa_devuelve_415(client, admin, producto):
    # Archivo con extensión .png pero con contenido de texto plano (firma mágica inválida)
    contenido_trampa = b"ESTE ES UN TEXTO DISFRAZADO DE PNG"
    response = client.post(
        f"/productos/{producto.id}/imagen",
        files={"archivo": ("malicioso.png", contenido_trampa, "image/png")},
        headers=admin,
    )
    assert response.status_code == 415
    assert "firma mágica" in response.json().get("detail", "").lower()
