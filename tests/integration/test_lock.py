from concurrent.futures import ThreadPoolExecutor
from threading import Barrier
from sqlalchemy.orm import Session
from sqlalchemy import select
import pytest
from backend.core.exceptions import AppException
from backend.admin.demo import seed, add
from backend.orders.service import close, orders
from backend.orders.models import Ledger
from backend.payments.service import transact
from backend.pricing.service import locked, snapshot, active
from backend.offers.models import utcnow


def parallel(db, fn):
    barrier = Barrier(2)

    def run(_):
        with Session(db.get_bind(), autoflush=False) as other:
            barrier.wait(timeout=10)
            result = fn(other)
            other.commit()
            return result

    with ThreadPoolExecutor(2) as pool:
        return list(pool.map(run, range(2)))


def test_final_slot_and_deadline(db_session):
    db = db_session
    o = seed(db, "concurrent")
    add(db, o, 1, 9000, 59)
    db.commit()

    def join(other):
        offer = locked(other, o.id)
        add(other, offer, 1, 9000, 1)
        return snapshot(other, offer)["eligible_meals"]

    assert parallel(db, join) == [60, 60]
    assert [c.status for c in active(db, o.id)] == ["ELIGIBLE", "ELIGIBLE", "WAITLISTED"]
    with pytest.raises(AppException):
        close(db, o.id)
    o.closes_at = utcnow()
    db.commit()
    assert parallel(db, lambda other: close(other, o.id).quantity) == [60, 60]
    rows = orders(db, o.id)
    assert len(rows) == 2
    assert sum(r.amount for r in rows) == 60 * 7900
    o = locked(db, o.id)
    row = rows[0]
    transact(db, o, row, "fail", "a")
    assert row.status == "PAYMENT_FAILED"
    ref = transact(db, o, row, "capture", "b")
    assert transact(db, o, row, "capture", "b") == ref
    with pytest.raises(AppException):
        transact(db, o, row, "capture", "c")
    assert len(db.scalars(select(Ledger).filter_by(payment_id=ref.payment_id)).all()) == 2
    assert snapshot(db, o)["current_unit_price_paise"] == 7900


def test_minimum(db_session):
    o = seed(db_session, "minimum")
    add(db_session, o, 1, 8400, 1)
    db_session.commit()
    assert close(db_session, o.id, demo_clock=True).status == "MINIMUM_NOT_REACHED"
    assert orders(db_session, o.id) == []


def test_concurrent_offers_share_one_kitchen(db_session):
    from datetime import timedelta
    from queue import Queue

    db = db_session
    ids = Queue()
    for name in ("shared-a", "shared-b"):
        o = seed(db, name)
        o.scenario = None
        o.closes_at = utcnow() - timedelta(minutes=1)
        add(db, o, 1, 8400, 40)
        ids.put(o.id)
    db.commit()

    def lock_one(other):
        batch = close(other, ids.get_nowait())
        return batch.id, batch.quantity

    results = parallel(db, lock_one)
    assert sorted(q for _, q in results) == [0, 40]
    winner = locked(db, next(i for i, q in results if q))
    transact(db, winner, orders(db, winner.id)[0], "release", "release-slot")
    assert snapshot(db, winner)["status"] == "CANCELLED"
    db.commit()


def test_adjacent_windows_and_release(db_session):
    from datetime import timedelta

    db = db_session
    a = seed(db, "window-a")
    b = seed(db, "window-b")
    a.scenario = b.scenario = None
    a.closes_at = utcnow()
    b.closes_at = a.delivery_end
    b.delivery_start = b.closes_at + timedelta(hours=1)
    b.delivery_end = b.delivery_start + timedelta(hours=1)
    add(db, a, 1, 8400, 40)
    add(db, b, 1, 8400, 40)
    db.commit()
    close(db, a.id)
    assert snapshot(db, b)["eligible_meals"] == 40
    b.closes_at -= timedelta(minutes=1)
    assert snapshot(db, b)["eligible_meals"] == 0
    transact(db, a, orders(db, a.id)[0], "release", "restore")
    assert snapshot(db, b)["eligible_meals"] == 40
