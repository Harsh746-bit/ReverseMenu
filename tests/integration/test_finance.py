from datetime import timedelta
import pytest
from backend.admin.demo import seed, add
from backend.core.exceptions import AppException
from backend.orders.service import close, orders, advance
from backend.payments.service import transact, payment, settle
from backend.pricing.service import snapshot, active
from backend.offers.models import utcnow


def test_refund_reconciliation(db_session):
    db = db_session
    o = seed(db, "refund")
    add(db, o, 1, 10900, 10)
    db.commit()
    b = close(db, o.id, demo_clock=True)
    row = orders(db, b.id)[0]
    transact(db, o, row, "capture", "capture")
    with pytest.raises(AppException):
        transact(db, o, row, "refund", "early", 500)
    # Isolate ledger behaviour. Physical transitions exercised in test_golden.
    advance(db, o, b, "DELIVERED", "delivery.completed")
    entry = transact(db, o, row, "refund", "partial", 500)
    assert transact(db, o, row, "refund", "partial", 500) == entry
    with pytest.raises(AppException):
        transact(db, o, row, "refund", "partial", 600)
    transact(db, o, row, "refund", "remainder", row.amount - 500)
    assert payment(db, row).refunded == 109000
    assert settle(db, o).payout == 0
    with pytest.raises(AppException):
        transact(db, o, row, "refund", "extra", 1)


def test_release(db_session):
    db = db_session
    o = seed(db, "release")
    add(db, o, 2, 10900, 5)
    db.commit()
    b = close(db, o.id, demo_clock=True)
    rows = orders(db, b.id)
    transact(db, o, rows[0], "release", "stop")
    assert all(payment(db, r).status == "RELEASED" for r in rows)
    assert b.status == "CANCELLED"
    with pytest.raises(AppException):
        transact(db, o, rows[1], "capture", "retry")


def test_expiry(db_session):
    db = db_session
    o = seed(db, "expiry")
    add(db, o, 1, 10900, 10)
    db.flush()
    row = active(db, o.id)[0]
    row.expires_at = utcnow() - timedelta(seconds=1)
    assert snapshot(db, o)["eligible_meals"] == 0
    assert row.status == "EXPIRED"
