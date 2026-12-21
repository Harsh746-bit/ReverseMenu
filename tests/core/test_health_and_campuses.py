"""Tests for system health, PostgreSQL connectivity, campuses, and collection points."""

from fastapi.testclient import TestClient


def test_health_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["status"] == "healthy"


def test_database_health_endpoint(client: TestClient) -> None:
    res = client.get("/api/v1/health/database")
    assert res.status_code == 200
    body = res.json()
    assert body["success"] is True
    assert body["data"]["connected"] is True


def test_campuses_and_collection_points(client: TestClient) -> None:
    campuses_res = client.get("/api/v1/campuses")
    assert campuses_res.status_code == 200
    campuses = campuses_res.json()["data"]
    assert any(c["name"] == "MIT Academy of Engineering" for c in campuses)

    mitaoe = next(c for c in campuses if c["name"] == "MIT Academy of Engineering")
    cp_res = client.get(f"/api/v1/collection-points?campus_id={mitaoe['id']}")
    assert cp_res.status_code == 200
    names = {cp["name"] for cp in cp_res.json()["data"]}
    assert {"Hostel Gate", "Main Gate", "Campus Collection Point"}.issubset(names)
