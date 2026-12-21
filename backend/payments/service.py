"""Simulation only. All writers acquire the offer lock first."""

from uuid import uuid4
from sqlalchemy import select
from backend.orders.models import Batch, Order, Payment, Ledger, Refund, Settlement
from backend.commitments.models import Commitment
from backend.orders.service import orders, transition, advance, kitchen
from backend.pricing.service import check, refresh_neighbors, record, snapshot
from backend.notifications.events import emit
from backend.core.config import get_settings


def payment(db, row):
    return db.scalar(select(Payment).filter_by(order_id=row.id))


def transact(db, o, row, kind, key, amount=None):
    b = db.get(Batch, o.id)
    p = payment(db, row)
    check(kind in ("capture", "fail", "refund", "release"), "Unknown operation.")
    value = amount if kind == "refund" else p.amount
    prior = db.scalar(select(Ledger).filter_by(payment_id=p.id, key=key))
    if prior:
        check(prior.kind == kind and prior.amount == value, "Idempotency key conflict.")
        return prior
    if kind == "refund":
        check(
            b.status == "DELIVERED"
            and p.status in {"CAPTURED", "PARTIAL_REFUND"}
            and value
            and 0 < value <= p.amount - p.refunded,
            "Check refund amount and delivery status.",
        )
        p.refunded += value
        p.status = "REFUNDED" if p.refunded == p.amount else "PARTIAL_REFUND"
        transition(db, row, p.status)
        event = "refund.completed"
    else:
        check(
            b.status in {"PAYMENT_PENDING", "PAYMENT_FAILED"} and p.status in {"AUTHORIZED", "FAILED"},
            "Payment already resolved.",
        )
        check(
            p.amount
            == row.amount
            == row.quantity * b.price
            <= row.quantity * db.get(Commitment, row.commitment_id).max_unit_price_paise,
            "Authorization exceeded.",
        )
        if kind == "release":
            for other in orders(db, b.id):
                pay = payment(db, other)
                captured = pay.status == "CAPTURED"
                check(
                    not captured or b.status == "PAYMENT_FAILED",
                    "Resolve the failure before compensating payments.",
                )
                pay.status = "REFUNDED" if captured else "RELEASED"
                if other.id != row.id:
                    reversal = Ledger(
                        payment_id=pay.id,
                        reference=uuid4().hex,
                        key=uuid4().hex,
                        kind="refund" if captured else "release",
                        amount=pay.amount,
                    )
                    db.add(reversal)
                    db.flush()
                    if captured:
                        pay.refunded = pay.amount
                        db.add(Refund(entry_id=reversal.id, amount=pay.amount))
                        emit(db, o, "refund.completed", users=[other.student_id], public=False)
                db.get(Commitment, other.commitment_id).status = "CANCELLED"
            advance(db, o, b, "CANCELLED", "batch.cancelled")
            o.status = "CANCELLED"
            frozen = snapshot(db, o)
            frozen.pop("version")
            record(db, o, dict(frozen, status="CANCELLED", eligible_meals=0, available_capacity=0))
            refresh_neighbors(db, o)
            event = "payment.released"
        else:
            p.status = "CAPTURED" if kind == "capture" else "FAILED"
            transition(db, row, "PAYMENT_CONFIRMED" if kind == "capture" else "PAYMENT_FAILED")
            event = "payment.completed" if kind == "capture" else "payment.failed"
            db.flush()
            statuses = set(
                db.scalars(
                    select(Payment.status)
                    .join(Order, Order.id == Payment.order_id)
                    .where(Order.batch_id == b.id)
                )
            )
            b.status = "PAYMENT_FAILED" if "FAILED" in statuses else "PAYMENT_PENDING"
            if statuses == {"CAPTURED"}:
                b.status = "PAYMENT_CONFIRMED"
                kitchen(db, b.id).locked_quantity = b.quantity
    entry = Ledger(payment_id=p.id, reference=uuid4().hex, key=key, kind=kind, amount=value)
    db.add(entry)
    db.flush()
    if kind == "refund":
        db.add(Refund(entry_id=entry.id, amount=value))
    emit(db, o, event, users=[row.student_id], public=False)
    return entry


def settle(db, o):
    b = db.get(Batch, o.id)
    prev = db.scalar(select(Settlement).filter_by(batch_id=o.id))
    if prev:
        return prev
    check(b and b.status == "DELIVERED", "Deliver all trips before settlement.")
    cfg = get_settings()
    # Batches locked before policy snapshots retain the previous fallback.
    policy = b.terms.get(
        "simulation_policy",
        dict(fee=cfg.SIM_FEE, delivery=cfg.SIM_DELIVERY, tax=cfg.SIM_TAX, cost=cfg.SIM_VARIABLE_COST),
    )
    gross = b.price * b.quantity
    net = gross - sum(payment(db, r).refunded for r in orders(db, b.id))
    deductions = policy["fee"] + policy["delivery"] + policy["tax"]
    payout = max(0, net - deductions * b.quantity)
    s = Settlement(
        batch_id=b.id,
        gross=gross,
        payout=payout,
        contribution=payout - policy["cost"] * b.quantity,
        savings=(b.terms["reference"] - b.price) * b.quantity,
    )
    db.add(s)
    advance(db, o, b, "SETTLED", "batch.settled")
    o.status = "COMPLETED"
    return s
