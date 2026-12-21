from datetime import timedelta
from sqlalchemy import select
from backend.core.config import get_settings
from backend.core.models import CollectionPoint
from backend.offers.models import RestaurantOffer, OfferItem, PriceTier, KitchenBatch, utcnow
from backend.restaurants.models import RestaurantProfile


def login(client, role):
    r = client.post(
        "/api/v1/auth/login",
        json={
            "email": role + "@example.test",
            "password": getattr(get_settings(), "DEMO_" + role.upper() + "_PASSWORD"),
        },
    )
    return {"X-CSRF-Token": r.json()["data"]["csrf_token"]}


def fixture(db):
    cp = db.scalar(select(CollectionPoint).filter_by(name="Hostel Gate"))
    r = db.scalar(select(RestaurantProfile).where(RestaurantProfile.is_demo))
    end = utcnow() + timedelta(hours=1)
    o = RestaurantOffer(
        restaurant_profile_id=r.id,
        campus_id=cp.campus_id,
        title="Test thali",
        reference_price_paise=12900,
        minimum_quantity=1,
        maximum_capacity=1,
        closes_at=end,
        collection_point_id=cp.id,
        delivery_start=end + timedelta(hours=1),
        delivery_end=end + timedelta(hours=2),
        is_demo=True,
        items=[OfferItem(item_name="Roti", quantity_per_meal=3)],
        tiers=[PriceTier(minimum_quantity=1, unit_price_paise=7900)],
    )
    db.add(o)
    db.flush()
    db.add(KitchenBatch(offer_id=o.id, restaurant_profile_id=r.id))
    db.commit()
    return o


def test_private(client, db_session):
    o = fixture(db_session)
    url = "/api/v1/commitments"
    h = login(client, "student") | {"Idempotency-Key": "join"}
    p = dict(offer_id=o.id, offer_version=1, quantity=1, max_unit_price_paise=8000)
    assert client.post(url, json=p).status_code == 403
    assert client.post(url, headers=h, json=p | {"student_id": 1}).status_code == 422
    result = client.post(url, headers=h, json=p).json()["data"]
    assert result["status"] == "ELIGIBLE"
    assert client.post(url, headers=h, json=p).json()["data"] == result
    assert client.post(url, headers=h | {"Idempotency-Key": "duplicate"}, json=p).status_code == 409
    assert "max_unit" not in client.get(f"/api/v1/pricing/{o.id}").text
    path = url + "/" + str(result["id"])
    assert (
        client.patch(path, headers=h, json={"quantity": 1, "max_unit_price_paise": 8300}).status_code == 200
    )
    assert client.delete(path, headers=h).json()["data"]["status"] == "WITHDRAWN"
    assert client.get(url + "/me").json()["data"][0]["status"] == "WITHDRAWN"
    assert client.get("/api/v1/admin/overview").status_code == 403


def test_owner_lock_and_history(client, db_session):
    from backend.orders.service import close
    from backend.admin.demo import seed, add
    from backend.orders.service import orders
    from backend.pricing.service import active

    other = seed(db_session, "someone-else")
    add(db_session, other, 1, 10900, 10)
    db_session.commit()
    foreign = active(db_session, other.id)[0]
    close(db_session, other.id, demo_clock=True)
    db_session.commit()
    foreign_order = orders(db_session, other.id)[0]
    o = fixture(db_session)
    h = login(client, "student") | {"Idempotency-Key": "owner"}
    url = "/api/v1/commitments"
    assert client.delete(f"{url}/{foreign.id}", headers=h).status_code == 404
    assert client.get(f"/api/v1/orders/{foreign_order.id}").status_code == 404
    p = dict(offer_id=o.id, offer_version=1, quantity=1, max_unit_price_paise=7900)
    cid = client.post(url, headers=h, json=p).json()["data"]["id"]
    o.closes_at = utcnow()
    db_session.commit()
    close(db_session, o.id)
    db_session.commit()
    assert client.delete(f"{url}/{cid}", headers=h).status_code == 409
    assert client.get("/api/v1/orders").json()["data"][0]["amount_paise"] == 7900
    assert client.get(f"/api/v1/batches/{o.id}").json()["data"]["price"] == 7900
    assert client.post(f"/api/v1/batches/{o.id}/lock", headers=h).status_code == 403
