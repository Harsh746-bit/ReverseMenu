"""Tests for authentication, session lifecycle, CSRF protection, and RBAC."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.authentication.models import Session as AuthSession
from backend.core.config import get_settings
from backend.core.constants import CSRF_HEADER_NAME, SESSION_COOKIE_NAME
from backend.core.security import hash_session_token


def _login_as(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def test_invalid_credentials_rejected(client: TestClient) -> None:
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "student@example.test", "password": "WrongPassword!"},
    )
    assert res.status_code == 401
    body = res.json()
    assert body["success"] is False
    assert body["error"]["code"] == "INVALID_CREDENTIALS"


def test_unauthenticated_access_returns_401(client: TestClient) -> None:
    for path in [
        "/api/v1/auth/me",
        "/api/v1/students/me",
        "/api/v1/restaurants/me",
        "/api/v1/deliveries/me",
        "/api/v1/admin/overview",
        "/api/v1/integrations/mcp/status",
    ]:
        res = client.get(path)
        assert res.status_code == 401, f"Expected 401 for {path}, got {res.status_code}"


def test_student_login_session_restore_profile_and_rbac(client: TestClient) -> None:
    settings = get_settings()
    csrf = _login_as(client, "student@example.test", settings.DEMO_STUDENT_PASSWORD)

    me_res = client.get("/api/v1/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["data"]["role"] == "STUDENT"

    profile_res = client.get("/api/v1/students/me")
    assert profile_res.status_code == 200
    profile = profile_res.json()["data"]
    assert profile["full_name"] == "Harsh"
    assert profile["monthly_budget_paise"] == 100000
    assert profile["preferred_meal_budget_paise"] == 8500
    assert profile["preferred_collection_point_name"] == "Hostel Gate"

    # Student cannot access admin, restaurant, or delivery routes
    assert client.get("/api/v1/admin/overview").status_code == 403
    assert client.get("/api/v1/restaurants/me").status_code == 403
    assert client.get("/api/v1/deliveries/me").status_code == 403
    assert client.get("/api/v1/integrations/mcp/status").status_code == 403

    # Logout without CSRF fails with 403
    assert client.post("/api/v1/auth/logout").status_code == 403

    # Logout with CSRF succeeds and revokes session
    saved_cookie = client.cookies.get(SESSION_COOKIE_NAME)
    logout_res = client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})
    assert logout_res.status_code == 200

    # Reusing revoked cookie is rejected
    assert client.get("/api/v1/auth/me").status_code == 401
    if saved_cookie:
        client.cookies.set(SESSION_COOKIE_NAME, saved_cookie)
        assert client.get("/api/v1/auth/me").status_code == 401


def test_restaurant_delivery_and_admin_profiles_and_rbac(client: TestClient) -> None:
    settings = get_settings()

    # Restaurant
    csrf = _login_as(client, "restaurant@example.test", settings.DEMO_RESTAURANT_PASSWORD)
    rest_res = client.get("/api/v1/restaurants/me")
    assert rest_res.status_code == 200
    assert rest_res.json()["data"]["restaurant_name"] == "Demo Kitchen A"
    assert rest_res.json()["data"]["maximum_capacity"] == 60
    assert client.get("/api/v1/students/me").status_code == 403
    assert client.get("/api/v1/admin/overview").status_code == 403
    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})

    # Delivery
    csrf = _login_as(client, "delivery@example.test", settings.DEMO_DELIVERY_PASSWORD)
    del_res = client.get("/api/v1/deliveries/me")
    assert del_res.status_code == 200
    assert del_res.json()["data"]["vehicle_type"] == "Two-wheeler"
    assert client.get("/api/v1/admin/overview").status_code == 403
    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})

    # Admin
    csrf = _login_as(client, "admin@example.test", settings.DEMO_ADMIN_PASSWORD)
    admin_res = client.get("/api/v1/admin/overview")
    assert admin_res.status_code == 200
    overview = admin_res.json()["data"]
    assert overview["total_users"] >= 4
    assert overview["student_count"] >= 1
    assert overview["restaurant_count"] >= 1
    assert overview["delivery_partner_count"] >= 1
    assert overview["campus_count"] >= 1
    assert overview["database_connected"] is True
    assert overview["mcp_mode"] == "mock"
    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})


def test_expired_session_rejected(client: TestClient, db_session: Session) -> None:
    settings = get_settings()
    _login_as(client, "student@example.test", settings.DEMO_STUDENT_PASSWORD)
    raw_cookie = client.cookies.get(SESSION_COOKIE_NAME)
    assert raw_cookie is not None

    session_row = db_session.scalar(
        select(AuthSession).where(AuthSession.hashed_session_token == hash_session_token(raw_cookie))
    )
    assert session_row is not None
    session_row.expires_at = datetime.now(timezone.utc) - timedelta(minutes=5)
    db_session.commit()

    res = client.get("/api/v1/auth/me")
    assert res.status_code == 401
    assert res.json()["error"]["code"] == "SESSION_EXPIRED"
