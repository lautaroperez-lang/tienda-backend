def test_registro_sin_consentimiento_rechazado(client):
    payload = {
        "nombre": "Sin Consentimiento",
        "email": "sin_consentimiento@frutimix.com",
        "password": "secretpassword",
        "acepto_tratamiento": False,
    }
    response = client.post("/auth/registro", json=payload)
    assert response.status_code == 400
    assert "tratamiento de datos" in response.json().get("detail", "").lower()


def test_registro_con_consentimiento_exitoso(client):
    payload = {
        "nombre": "Con Consentimiento",
        "email": "con_consentimiento@frutimix.com",
        "password": "secretpassword",
        "acepto_tratamiento": True,
    }
    response = client.post("/auth/registro", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert data["email"] == "con_consentimiento@frutimix.com"
    assert data["nombre"] == "Con Consentimiento"
    assert "id" in data


def test_registro_email_duplicado_rechazado(client):
    payload = {
        "nombre": "Duplicado Test",
        "email": "duplicado@frutimix.com",
        "password": "secretpassword",
        "acepto_tratamiento": True,
    }
    res1 = client.post("/auth/registro", json=payload)
    assert res1.status_code == 201

    res2 = client.post("/auth/registro", json=payload)
    assert res2.status_code == 400
    assert "ya está registrado" in res2.json().get("detail", "")
