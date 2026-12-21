from sqlalchemy import select
from backend.core.config import get_settings
from backend.notifications.events import emit
from backend.offers.models import KitchenBatch, utcnow
from backend.orders.models import Batch, Order, History, Item, Payment
from backend.pricing.service import active, check, locked, snapshot, record, route, refresh_neighbors


def orders(db, bid):
    return list(db.scalars(select(Order).filter_by(batch_id=bid).order_by(Order.id)))


def transition(db, order, status):
    order.status = status
    db.add(History(order_id=order.id, status=status))


def advance(db, o, b, status, event):
    b.status = status
    rows = orders(db, b.id)
    for row in rows:
        transition(db, row, status)
    emit(db, o, event, users=[row.student_id for row in rows])


def kitchen(db, oid):
    return db.scalar(select(KitchenBatch).filter_by(offer_id=oid))


def close(db, oid, *, demo_clock=False):
    o = locked(db, oid)
    b = db.get(Batch, oid)
    if b:
        return b
    check(
        o.status == "OPEN" and (utcnow() >= o.closes_at or (demo_clock and o.scenario and o.is_demo)),
        "Closing deadline has not been reached.",
    )
    q = snapshot(db, o, closing=True)
    price = q["current_unit_price_paise"]
    if price and not demo_clock and utcnow() >= o.delivery_end:
        price = None
        q.update(current_unit_price_paise=None, eligible_meals=0)
    cp = route(db, o)
    cfg = get_settings()
    terms = {
        "simulation_policy": dict(
            fee=cfg.SIM_FEE, delivery=cfg.SIM_DELIVERY, tax=cfg.SIM_TAX, cost=cfg.SIM_VARIABLE_COST
        ),
        "title": o.title,
        "reference": o.reference_price_paise,
        "version": o.version,
        "pickup": o.restaurant_profile.restaurant_name + " · " + o.restaurant_profile.address,
        "destination": f"{cp.campus.name}, {cp.campus.city} · {cp.name}" if cp else "",
        "start": o.delivery_start.isoformat() if o.delivery_start else None,
        "end": o.delivery_end.isoformat() if o.delivery_end else None,
        "items": [[i.item_name, i.quantity_per_meal, i.unit] for i in o.items],
        "tiers": [[t.minimum_quantity, t.unit_price_paise] for t in o.tiers],
    }
    b = Batch(
        id=oid,
        status="PAYMENT_PENDING" if price else "MINIMUM_NOT_REACHED",
        price=price,
        quantity=q["eligible_meals"],
        terms=terms,
    )
    o.status = "LOCKED" if price else "CANCELLED"
    db.add(b)
    db.flush()
    participants = active(db, oid)
    for c in participants:
        if not price or c.status != "ELIGIBLE":
            c.status = "CANCELLED"
            emit(db, o, "commitment.cancelled", users=[c.student_id], public=False)
            continue
        check(price and price <= c.max_unit_price_paise, "Authorization exceeded.")
        c.status = "LOCKED"
        c.confirmed_at = utcnow()
        row = Order(
            batch_id=oid,
            commitment_id=c.id,
            student_id=c.student_id,
            quantity=c.quantity,
            amount=price * c.quantity,
            status="LOCKED",
        )
        db.add(row)
        db.flush()
        transition(db, row, "LOCKED")
        transition(db, row, "PAYMENT_PENDING")
        for name, qty, unit in terms["items"]:
            db.add(Item(order_id=row.id, name=name, quantity=qty * c.quantity, unit=unit))
        db.add(Payment(order_id=row.id, status="AUTHORIZED", amount=row.amount))
    record(
        db,
        o,
        dict(
            q,
            status=o.status,
            waiting_meals=0,
            next_threshold=None,
            next_unit_price_paise=None,
            additional_eligible_meals_needed=None,
        ),
    )
    if price:
        refresh_neighbors(db, o)
    emit(db, o, "batch.locked" if price else "batch.cancelled", users=[c.student_id for c in participants])
    return b
