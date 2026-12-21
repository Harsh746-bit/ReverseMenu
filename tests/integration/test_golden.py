from backend.core.config import get_settings
from sqlalchemy import select
from backend.orders.models import Order
from backend.deliveries.models import DeliveryPartnerProfile
from backend.offers.models import KitchenBatch


def test_golden(client, db_session):
    def login(role):
        token = client.post(
            "/api/v1/auth/login",
            json={
                "email": role + "@example.test",
                "password": getattr(get_settings(), "DEMO_" + role.upper() + "_PASSWORD"),
            },
        ).json()["data"]["csrf_token"]
        client.headers.update({"X-CSRF-Token": token})

    def post(path, expected=200, **p):
        r = client.post("/api/v1/" + path, json=p)
        assert r.status_code == expected, r.text
        return r.json().get("data")

    login("admin")

    def demo(action, **p):
        return post("admin/demo", action=action, **p)

    demo("regular")
    q = demo("six")["quote"]
    assert (
        q["current_unit_price_paise"],
        q["eligible_meals"],
        q["waiting_meals"],
        q["additional_eligible_meals_needed"],
    ) == (8400, 43, 6, 1)
    unlocked = demo("one")
    assert unlocked["quote"]["current_unit_price_paise"] == 7900
    assert (
        demo("withdraw", commitment_id=unlocked["participants"][-1]["id"])["quote"][
            "current_unit_price_paise"
        ]
        == 8400
    )
    demo("one")
    b = demo("advance")["batch"]
    bid = b["id"]
    assert b["price"] * b["quantity"] == 395000
    assert demo("capture")["batch"]["status"] == "PAYMENT_CONFIRMED"
    login("restaurant")
    k = db_session.scalar(select(KitchenBatch).filter_by(offer_id=bid))
    for status in ["PREPARING", "READY_FOR_PICKUP"]:
        res = client.patch(f"/api/v1/kitchen/{k.id}/status", json={"status": status})
        assert res.status_code == 200, res.text
        assert (
            next(i for i in res.json()["data"]["prep_breakdown"] if i["item_name"] == "Roti")[
                "total_required"
            ]
            == 150
        )
    login("admin")
    uid = db_session.scalar(select(DeliveryPartnerProfile.user_id))
    path = f"deliveries/plan/{bid}?rider_user_id={uid}"
    assert post(path) == [15, 15, 15, 5]
    post(path, 409)
    login("delivery")
    post("admin/demo", 403, action="reset")
    for t in client.get("/api/v1/deliveries/trips").json()["data"]:
        path = "deliveries/trips/" + str(t["id"])
        for step in [
            "ACCEPTED",
            "ARRIVED_AT_RESTAURANT",
            "PICKED_UP",
            "OUT_FOR_DELIVERY",
            "ARRIVED_AT_CAMPUS",
        ]:
            if step == "PICKED_UP":
                post(path, 409, status=step, quantity=0)
            result = post(path, status=step, quantity=t["quantity"])
        post(path, 409, status="DELIVERED", code="bad")
        post(path, status="DELIVERED", code=result["simulation_code"])
        post(path, 409, status="DELIVERED", code=result["simulation_code"])
    login("admin")
    oid = db_session.scalar(select(Order.id).filter_by(batch_id=bid))
    post(f"orders/{oid}/simulate", 409, action="refund", key="too-high", amount_paise=7901)
    result = post(f"batches/{bid}/settle")
    assert (result["payout"], result["savings"], result["contribution"]) == (310000, 250000, 70000)
    assert post(f"batches/{bid}/settle") == result
