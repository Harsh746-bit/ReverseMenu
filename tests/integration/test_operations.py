from backend.core.config import get_settings
from backend.integrations.mcp.adapter import get_mcp_adapter
from backend.forecasting.report import benchmark
from backend.core import websocket
from sqlalchemy.orm import sessionmaker


def test_operations(client, db_session, monkeypatch):
    settings = get_settings()
    login = client.post(
        "/api/v1/auth/login", json={"email": "admin@example.test", "password": settings.DEMO_ADMIN_PASSWORD}
    )
    h = {"X-CSRF-Token": login.json()["data"]["csrf_token"]}
    r = client.get("/api/v1/admin/operations").json()["data"]
    assert "max_unit_price_paise" not in str(r)
    assert r["demo"]
    monkeypatch.setattr(websocket, "SessionLocal", sessionmaker(db_session.get_bind()))
    token = client.cookies.get("reversemenu_session")
    assert websocket.read(token, "user-999", None) is None
    version = websocket.read(token, "admin", None)[0]["version"]
    client.post("/api/v1/admin/demo", json={"scenario": "practice", "action": "reset"}, headers=h)
    assert "offer.created" in {e["event"] for e in websocket.read(token, "admin", version)}
    monkeypatch.setattr(settings, "APP_ENV", "staging")
    assert client.post("/api/v1/admin/demo", json={}, headers=h).status_code == 403
    monkeypatch.setattr(settings, "DEMO_ACCOUNTS_ENABLED", False)
    assert client.post("/api/v1/admin/demo", json={}, headers=h).status_code == 401
    assert websocket.read(token, "admin", None) is None


def test_report_and_adapter():
    report = benchmark()
    assert len(report["week"]) == 7
    assert min(report["validation"], key=lambda m: report["validation"][m]["mae"]) == report["selected"]
    assert all(d["meals"] == d["Thali"] + d["Rice bowls"] for d in report["week"])
    adapter = get_mcp_adapter()
    name = adapter.get_status().discovered_tools[0].name
    assert adapter.invoke_tool(name).success
    assert not adapter.invoke_tool(name, {"unexpected": True}).success
