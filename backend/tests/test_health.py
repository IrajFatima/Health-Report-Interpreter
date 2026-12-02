from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint():
    response = client.get("/api/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert data["persistentStorage"] is False
    assert data["aiMode"] in {"mock", "real"}


def test_samples_endpoint():
    response = client.get("/api/reports/samples")
    assert response.status_code == 200
    data = response.json()
    assert len(data["samples"]) >= 3
    ids = {s["id"] for s in data["samples"]}
    assert {"cbc-lab", "chest-xray", "prescription"}.issubset(ids)
