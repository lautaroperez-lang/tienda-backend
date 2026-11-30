def test_salud_devuelve_200_y_ok(client):
    response = client.get("/salud")
    assert response.status_code == 200
    assert response.json() == {"estado": "ok", "base": "ok"}
