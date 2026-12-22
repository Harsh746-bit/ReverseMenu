"""Automated tests for Member 2 Restaurant, Offers, Kitchen Prep, and Forecasting APIs."""

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from backend.core.config import get_settings
from backend.core.constants import CSRF_HEADER_NAME
from backend.offers.models import KitchenBatch, RestaurantOffer


def _login_restaurant(client: TestClient) -> str:
    settings = get_settings()
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "restaurant@example.test", "password": settings.DEMO_RESTAURANT_PASSWORD},
    )
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def _login_student(client: TestClient) -> str:
    settings = get_settings()
    res = client.post(
        "/api/v1/auth/login",
        json={"email": "student@example.test", "password": settings.DEMO_STUDENT_PASSWORD},
    )
    assert res.status_code == 200
    return res.json()["data"]["csrf_token"]


def test_restaurant_profile_update_and_demand_inbox(client: TestClient) -> None:
    csrf = _login_restaurant(client)

    patch_res = client.patch(
        "/api/v1/restaurants/me",
        json={"is_available": False, "maximum_capacity": 60},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["data"]["is_available"] is False

    # Restore availability
    restore_res = client.patch(
        "/api/v1/restaurants/me",
        json={"is_available": True},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert restore_res.status_code == 200

    all_inbox_res = client.get("/api/v1/restaurants/demands")
    assert all_inbox_res.status_code == 200
    assert len(all_inbox_res.json()["data"]) >= 30

    inbox_res = client.get("/api/v1/restaurants/demands?dietary_tag=Vegetarian")
    assert inbox_res.status_code == 200
    demands = inbox_res.json()["data"]
    assert len(demands) >= 1
    assert all(d["dietary_tag"] == "Vegetarian" for d in demands)
    assert all(d["is_demo"] is True for d in demands)

    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})


def test_offer_creation_validation_ranking_and_lock_protection(
    client: TestClient, db_session: Session
) -> None:
    csrf = _login_restaurant(client)
    campuses = client.get("/api/v1/campuses").json()["data"]
    campus_id = campuses[0]["id"]
    closes_at = (datetime.now(timezone.utc) + timedelta(hours=3)).isoformat()

    # Reject non-descending pricing tiers
    bad_tier_res = client.post(
        "/api/v1/offers",
        json={
            "campus_id": campus_id,
            "title": "Invalid Tier Offer",
            "reference_price_paise": 12900,
            "maximum_capacity": 60,
            "minimum_quantity": 10,
            "prep_time_minutes": 30,
            "closes_at": closes_at,
            "items": [{"item_name": "Roti", "quantity_per_meal": 3, "unit": "pcs"}],
            "tiers": [
                {"minimum_quantity": 10, "unit_price_paise": 9000},
                {"minimum_quantity": 30, "unit_price_paise": 9500},
            ],
        },
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert bad_tier_res.status_code == 422

    # Valid offer creation
    create_res = client.post(
        "/api/v1/offers",
        json={
            "campus_id": campus_id,
            "demand_cluster_id": 101,
            "title": "Maharaja Veg Thali",
            "description": "Paneer, Dal, 3 Rotis, Rice",
            "dietary_tag": "Vegetarian",
            "reference_price_paise": 12900,
            "maximum_capacity": 60,
            "minimum_quantity": 10,
            "prep_time_minutes": 35,
            "closes_at": closes_at,
            "items": [
                {"item_name": "Roti", "quantity_per_meal": 3, "unit": "pcs"},
                {"item_name": "Paneer Masala", "quantity_per_meal": 1, "unit": "bowl"},
            ],
            "tiers": [
                {"minimum_quantity": 10, "unit_price_paise": 10900},
                {"minimum_quantity": 30, "unit_price_paise": 8900},
                {"minimum_quantity": 50, "unit_price_paise": 7900},
            ],
        },
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert create_res.status_code == 201
    offer = create_res.json()["data"]
    offer_id = offer["id"]
    assert offer["ranking_score"] > 0
    assert offer["is_demo_rating"] is True
    assert len(offer["tiers"]) == 3

    # List & get detail
    list_res = client.get("/api/v1/offers?mine_only=true")
    assert list_res.status_code == 200
    assert any(o["id"] == offer_id for o in list_res.json()["data"])

    detail_res = client.get(f"/api/v1/offers/{offer_id}")
    assert detail_res.status_code == 200
    assert detail_res.json()["data"]["title"] == "Maharaja Veg Thali"

    # Update while OPEN succeeds
    update_res = client.patch(
        f"/api/v1/offers/{offer_id}",
        json={"prep_time_minutes": 30},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert update_res.status_code == 200
    assert update_res.json()["data"]["prep_time_minutes"] == 30

    # Simulate LOCKED offer and verify PATCH is rejected with 400
    db_offer = db_session.get(RestaurantOffer, offer_id)
    assert db_offer is not None
    db_offer.status = "LOCKED"
    db_session.commit()

    locked_res = client.patch(
        f"/api/v1/offers/{offer_id}",
        json={"title": "Should Fail"},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert locked_res.status_code == 400
    assert locked_res.json()["error"]["code"] == "OFFER_LOCKED"

    # Verify student cannot update restaurant offer (403)
    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})
    student_csrf = _login_student(client)
    forbidden_res = client.patch(
        f"/api/v1/offers/{offer_id}",
        json={"title": "Unauthorized"},
        headers={CSRF_HEADER_NAME: student_csrf},
    )
    assert forbidden_res.status_code == 403
    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: student_csrf})


def test_kitchen_batch_transitions_profitability_and_forecast(
    client: TestClient, db_session: Session
) -> None:
    csrf = _login_restaurant(client)

    from backend.admin.demo import seed, add
    from backend.orders.service import close, orders, kitchen
    from backend.payments.service import transact

    offer = seed(db_session, "kitchen")
    add(db_session, offer, 1, 8400, 50)
    db_session.commit()
    batches_res = client.get("/api/v1/kitchen/batches")
    assert batches_res.status_code == 200
    batches = batches_res.json()["data"]
    assert len(batches) >= 1
    batch_id = kitchen(db_session, offer.id).id

    # Verify preparation is BLOCKED while batch is provisional/unconfirmed
    blocked_res = client.patch(
        f"/api/v1/kitchen/{batch_id}/status",
        json={"status": "PREPARING"},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert blocked_res.status_code == 400
    assert blocked_res.json()["error"]["code"] == "BATCH_NOT_CONFIRMED"

    # Simulate LOCKED offer with 50 confirmed meals and verify 50 * 3 = 150 rotis calculation
    db_batch = db_session.get(KitchenBatch, batch_id)
    assert db_batch is not None
    close(db_session, offer.id, demo_clock=True)
    db_session.commit()
    assert (
        client.patch(
            f"/api/v1/kitchen/{batch_id}/status",
            json={"status": "PREPARING"},
            headers={CSRF_HEADER_NAME: csrf},
        ).status_code
        == 400
    )
    transact(db_session, offer, orders(db_session, offer.id)[0], "capture", "kitchen")
    db_session.commit()

    prep_res = client.patch(
        f"/api/v1/kitchen/{batch_id}/status",
        json={"status": "PREPARING"},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert prep_res.status_code == 200
    prep_data = prep_res.json()["data"]
    assert prep_data["status"] == "PREPARING"
    roti_item = next(i for i in prep_data["prep_breakdown"] if i["item_name"] == "Roti")
    assert roti_item["total_required"] == 150

    # Invalid skip transition (PREPARING -> HANDED_OVER) rejected
    bad_transition = client.patch(
        f"/api/v1/kitchen/{batch_id}/status",
        json={"status": "HANDED_OVER"},
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert bad_transition.status_code == 400

    # Profitability calculator: Rs 62 - Rs 48 = Rs 14/meal -> Rs 700 for 50 meals
    prof_res = client.post(
        "/api/v1/restaurants/profitability/calculate",
        json={
            "payout_per_meal_paise": 6200,
            "variable_cost_per_meal_paise": 4800,
            "batch_quantity": 50,
        },
        headers={CSRF_HEADER_NAME: csrf},
    )
    assert prof_res.status_code == 200
    prof_data = prof_res.json()["data"]
    assert prof_data["contribution_per_meal_paise"] == 1400
    assert prof_data["total_contribution_paise"] == 70000
    assert prof_data["is_profitable"] is True

    # Forecast endpoint
    forecast_res = client.get("/api/v1/forecast")
    assert forecast_res.status_code == 200
    forecast_data = forecast_res.json()["data"]
    assert forecast_data["is_demo"] is True
    assert len(forecast_data["points"]) == 7

    client.post("/api/v1/auth/logout", headers={CSRF_HEADER_NAME: csrf})
