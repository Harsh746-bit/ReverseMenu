from datetime import timedelta
from secrets import token_urlsafe

import pytest
from sqlalchemy import select

from backend.admin.demo import add, seed
from backend.core.config import get_settings
from backend.core.exceptions import AppException
from backend.demands.models import Demand
from backend.offers.models import utcnow
from backend.orders.service import close, orders
from backend.payments.service import payment, settle, transact
from backend.recommendations.match import parse, score


def test_matching_and_parser():
    x = parse("2 roti with dal under ₹90 at 8 pm")
    assert x["hour"] == 20 and x["cap"] == 9000 and x["components"][0]["quantity_per_meal"] == 2
    start = utcnow()
    a, b = [
        Demand(
            title=x["title"],
            components=x["components"],
            campus_id=3,
            point_id=2,
            diet="Jain",
            start=start,
            end=start + timedelta(hours=1),
        )
        for _ in range(2)
    ]
    assert score(a, b, 9000, 4500) == pytest.approx(0.9)
    b.point_id = 5
    assert score(a, b, 9000, 9000) == 0
    b.point_id = 2
    b.diet = "Vegetarian"
    assert score(a, b, 9000, 9000) == 0


def test_campus_market(client):
    root = "/api/v1/"

    def login(role, email=None, password=None):
        r = client.post(
            root + "auth/login",
            json=dict(
                email=email or role + "@example.test",
                password=password or getattr(get_settings(), "DEMO_" + role.upper() + "_PASSWORD"),
            ),
        )
        client.headers.update({"X-CSRF-Token": r.json()["data"]["csrf_token"]})

    def post(path, body, status=200):
        r = client.post(root + path, json=body)
        assert r.status_code == status, r.text
        return r.json().get("data")

    def get(path):
        return client.get(root + path).json()["data"]

    login("student")
    p = get("students/me")
    start = utcnow() + timedelta(hours=3)
    parts = [dict(item_name="Poha", quantity_per_meal=2, unit="portion")]
    body = dict(
        title="Poha bowl",
        components=parts,
        quantity=2,
        cap=9073,
        start=start.isoformat(),
        end=(start + timedelta(hours=1)).isoformat(),
    )
    did = post("demands", body)["id"]
    assert post("demands", body)["matches"] == [did]
    assert post("demands", dict(body, separate=True))["id"] != did
    post(f"demands/save/demand/{did}", {})
    assert f"demand-{did}" in get("demands")["saved"]
    email = "member-" + token_urlsafe(6) + "@example.test"
    password = token_urlsafe(18)
    prefs = {
        k: p[k]
        for k in (
            "campus_id",
            "preferred_collection_point_id",
            "dietary_preference",
            "monthly_budget_paise",
            "preferred_meal_budget_paise",
        )
    }
    account = dict(
        **prefs,
        full_name="Campus Student",
        email=email,
        password=password,
        hostel="Hostel A",
        restrictions="milk",
    )
    post("students/register", account)
    post("students/register", account, 409)
    login("student", email, password)
    post(f"demands/{did}/join", dict(quantity=1, cap=8951))
    post(f"demands/{did}/join", dict(quantity=1, cap=8951), 409)
    room = next(r for r in get("demands")["rooms"] if r["id"] == did)
    assert room["mine"]["cap"] == 8951 and "9073" not in str(room)
    login("restaurant")
    row = next(d for d in get("restaurants/demands") if d["demand_cluster_id"] == did)
    assert row["participant_count"] == 2 and row["requested_quantity"] == 3
    assert not row["is_demo"] and row["components"] == parts
    assert not any(k in str(row) for k in [email, "9073", "8951"])
    offer = dict(
        campus_id=p["campus_id"],
        title="Poha bowl",
        demand_cluster_id=did,
        items=parts,
        collection_point_id=p["preferred_collection_point_id"],
        delivery_start=body["start"],
        delivery_end=body["end"],
        closes_at=(start - timedelta(hours=1)).isoformat(),
        maximum_capacity=12,
        minimum_quantity=2,
        reference_price_paise=12900,
        tiers=[dict(minimum_quantity=2, unit_price_paise=8000)],
    )
    post("offers", dict(offer, items=[dict(parts[0], quantity_per_meal=1)]), 409)
    post("offers", dict(offer, delivery_end=(start + timedelta(hours=2)).isoformat()), 409)
    post("offers", dict(offer, collection_point_id=9999999), 409)
    result = client.post(root + "offers", json=offer)
    assert result.is_success, result.text
    login("student", email, password)
    assert any(o["id"] == result.json()["data"]["id"] and o["fits"] for o in get("demands")["offers"])


def test_partial_failure_compensates_once(db_session):
    from sqlalchemy import select

    from backend.orders.models import Ledger, Refund

    db = db_session
    o = seed(db, "compensation")
    add(db, o, 2, 10900, 5)
    db.commit()
    b = close(db, o.id, demo_clock=True)
    one, two = orders(db, b.id)
    transact(db, o, one, "capture", "paid")
    transact(db, o, two, "fail", "failed")
    entry = transact(db, o, two, "release", "cancel-all")
    db.flush()
    assert transact(db, o, two, "release", "cancel-all") == entry
    assert b.status == "CANCELLED" and payment(db, two).status == "RELEASED"
    assert payment(db, one).refunded == one.amount
    assert db.scalars(
        select(Refund.amount).join(Ledger).filter(Ledger.payment_id == payment(db, one).id)
    ).all() == [one.amount]
    with pytest.raises(AppException):
        settle(db, o)


def test_split_parcels_and_private_codes(db_session):
    from backend.deliveries.models import DeliveryPartnerProfile
    from backend.deliveries.trips import Move, move, plan
    from backend.orders.models import Trip
    from backend.orders.router import detail
    from backend.orders.service import advance, kitchen

    db = db_session
    o = seed(db, "parcels")
    add(db, o, 2, 10900, 10)
    db.commit()
    b = close(db, o.id, demo_clock=True)
    rows = orders(db, b.id)
    for order in rows:
        transact(db, o, order, "capture", "paid")
    o.scenario = None
    kitchen(db, b.id).status = "READY_FOR_PICKUP"
    advance(db, o, b, "READY_FOR_PICKUP", "preparation.completed")
    rider = db.scalar(select(DeliveryPartnerProfile))
    db.commit()
    assert plan(o.id, rider.user_id, db=db).data == [15, 5]
    assert [[t["quantity"] for t in detail(db, r)["trips"]] for r in rows] == [[10], [5, 5]]
    tid = db.scalar(select(Trip.id).filter_by(batch_id=b.id, sequence=1))

    def step(status, **kwargs):
        return move(tid, Move(status=status, **kwargs), user=rider.user, db=db).data

    for status in ["ACCEPTED", "ARRIVED_AT_RESTAURANT", "PICKED_UP", "OUT_FOR_DELIVERY", "ARRIVED_AT_CAMPUS"]:
        info = step(status, quantity=15)
    assert info["simulation_code"] is None
    first, second = [detail(db, r)["trips"][0] for r in rows]
    assert first["simulation_code"] and first["simulation_code"] != second["simulation_code"]
    with pytest.raises(AppException):
        step("DELIVERED", parcel_id=first["parcel_id"], code=second["simulation_code"])
    for x in (first, second):
        result = step("DELIVERED", parcel_id=x["parcel_id"], code=x["simulation_code"])
        assert result["status"] == ("ARRIVED_AT_CAMPUS" if x is first else "DELIVERED")
        with pytest.raises(AppException):
            step("DELIVERED", parcel_id=x["parcel_id"], code=x["simulation_code"])
    assert detail(db, rows[0])["trips"][0]["simulation_code"] is None
