"""Exercise cookie attributes, cross-origin credentials and CSRF recovery under HTTPS."""
from fastapi.testclient import TestClient
from backend.core.config import get_settings
from backend.main import create_app
from backend.core.database import get_db

def test_sibling_domains(db_session,monkeypatch):
    settings=get_settings()
    origin="https://app.example.org"
    monkeypatch.setattr(settings,"CORS_ORIGINS",[origin])
    monkeypatch.setattr(settings,"SESSION_COOKIE_SECURE",True)
    monkeypatch.setattr(settings,"SESSION_COOKIE_SAMESITE","lax")
    app=create_app()
    app.dependency_overrides[get_db]=lambda:db_session
    with TestClient(app,base_url="https://api.example.org",headers={"Origin":origin}) as client:
        opts={"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"X-CSRF-Token, Idempotency-Key"}
        assert client.options("/api/v1/commitments",headers=opts).status_code==200
        assert client.options("/api/v1/commitments",headers=opts|{"Origin":"https://other.example.org"}).status_code==400
        r=client.post("/api/v1/auth/login",json={"email":"student@example.test","password":settings.DEMO_STUDENT_PASSWORD})
        assert r.headers["access-control-allow-origin"]==origin
        assert r.headers["access-control-allow-credentials"]=="true"
        assert any("HttpOnly" in c and "Secure" in c and "SameSite=lax" in c for c in r.headers.get_list("set-cookie"))
        assert client.get("/api/v1/auth/me").status_code==200
        token=client.get("/api/v1/auth/csrf").json()["data"]["csrf_token"]
        assert client.post("/api/v1/auth/logout",headers={"X-CSRF-Token":token}).status_code==200
        assert client.get("/api/v1/auth/me").status_code==401
