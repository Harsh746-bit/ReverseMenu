"""Tests for idempotent seed script and MCP mock diagnostics."""

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.config import get_settings
from backend.core.constants import CSRF_HEADER_NAME
from backend.core.models import Campus, CollectionPoint
from database.seeds.seed_dev import run_seed


def test_seed_script_is_idempotent(db_session: Session) -> None:
    before_users = db_session.scalar(select(func.count(User.id)))
    before_campuses = db_session.scalar(select(func.count(Campus.id)))
    before_points = db_session.scalar(select(func.count(CollectionPoint.id)))

    created = run_seed(db_session)
    db_session.commit()

    assert created == {"roles": 0, "users": 0, "collection_points": 0}
    assert db_session.scalar(select(func.count(User.id))) == before_users
    assert db_session.scalar(select(func.count(Campus.id))) == before_campuses
    assert db_session.scalar(select(func.count(CollectionPoint.id))) == before_points


def test_mcp_mock_status_as_admin(client: TestClient) -> None:
    settings = get_settings()
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": "admin@example.test", "password": settings.DEMO_ADMIN_PASSWORD},
    )
    assert login_res.status_code == 200
    csrf = login_res.json()["data"]["csrf_token"]

    mcp_res = client.get("/api/v1/integrations/mcp/status")
    assert mcp_res.status_code == 200
    data = mcp_res.json()["data"]
    assert data["mode"] == "mock"
    assert data["status"] == "Mock"
    assert data["is_mock"] is True
    assert len(data["discovered_tools"]) >= 1

    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})
