"""Fulfilment and simulation records. A batch shares its offer's key."""

from sqlalchemy import (
    Column,
    Integer,
    BigInteger,
    String,
    JSON,
    DateTime,
    CheckConstraint,
    ForeignKey,
    UniqueConstraint,
    Index,
    text,
)
from backend.core.database import Base
from backend.offers.models import utcnow


class Record:
    id = Column(Integer, primary_key=True)
    created_at = Column(DateTime(True), default=utcnow, nullable=False, index=True)


def ref(name):
    return Column(ForeignKey(name + ".id"), nullable=False, index=True)


class Quote(Record, Base):
    __tablename__ = "pricing_history"
    __table_args__ = (UniqueConstraint("offer_id", "version"),)
    offer_id = ref("restaurant_offers")
    version = Column(Integer, nullable=False)
    snapshot = Column(JSON, nullable=False)


class Batch(Base):
    __tablename__ = "order_batches"
    __table_args__ = (
        CheckConstraint("quantity >= 0 AND (quantity = 0 OR (price IS NOT NULL AND price > 0))"),
    )
    id = Column(ForeignKey("restaurant_offers.id"), primary_key=True)
    status = Column(String, nullable=False, index=True)
    price = Column(Integer)
    quantity = Column(Integer, nullable=False)
    terms = Column(JSON, nullable=False)
    created_at = Column(DateTime(True), default=utcnow, nullable=False)


class Order(Record, Base):
    __tablename__ = "orders"
    __table_args__ = (CheckConstraint("quantity > 0 AND amount > 0"),)
    batch_id = ref("order_batches")
    commitment_id = Column(ForeignKey("commitments.id"), nullable=False, unique=True)
    student_id = ref("users")
    quantity = Column(Integer, nullable=False)
    amount = Column(BigInteger, nullable=False)
    status = Column(String, nullable=False, index=True)


class Item(Record, Base):
    __tablename__ = "order_items"
    order_id = ref("orders")
    name = Column(String, nullable=False)
    quantity = Column(Integer, nullable=False)
    unit = Column(String, nullable=False)


class History(Record, Base):
    __tablename__ = "order_status_history"
    order_id = ref("orders")
    status = Column(String, nullable=False)


class Payment(Record, Base):
    __tablename__ = "payments"
    __table_args__ = (CheckConstraint("amount > 0 AND refunded BETWEEN 0 AND amount"),)
    order_id = Column(ForeignKey("orders.id"), unique=True, nullable=False)
    status = Column(String, nullable=False)
    amount = Column(BigInteger, nullable=False)
    refunded = Column(BigInteger, default=0, nullable=False)


class Ledger(Record, Base):
    __tablename__ = "financial_ledger_entries"
    __table_args__ = (
        UniqueConstraint("payment_id", "key"),
        CheckConstraint("amount >= 0"),
    )
    payment_id = ref("payments")
    key = Column(String, nullable=False)
    reference = Column(String, unique=True, nullable=False)
    kind = Column(String, nullable=False)
    amount = Column(BigInteger, nullable=False)


class Refund(Record, Base):
    __tablename__ = "refunds"
    __table_args__ = (CheckConstraint("amount > 0"),)
    entry_id = Column(ForeignKey("financial_ledger_entries.id"), unique=True, nullable=False)
    amount = Column(BigInteger, nullable=False)


class Settlement(Record, Base):
    __tablename__ = "restaurant_settlements"
    __table_args__ = (CheckConstraint("payout >= 0 AND gross >= payout"),)
    batch_id = Column(ForeignKey("order_batches.id"), unique=True, nullable=False)
    gross = Column(BigInteger, nullable=False)
    payout = Column(BigInteger, nullable=False)
    contribution = Column(BigInteger, nullable=False)
    savings = Column(BigInteger, nullable=False)


class Trip(Record, Base):
    __tablename__ = "delivery_trips"
    __table_args__ = (
        CheckConstraint("quantity > 0 AND attempts >= 0"),
        UniqueConstraint("batch_id", "sequence"),
        Index(
            "one_active_trip",
            "rider_id",
            unique=True,
            postgresql_where=text("status NOT IN ('AVAILABLE','DELIVERED','CANCELLED')"),
        ),
    )
    batch_id = ref("order_batches")
    sequence = Column(Integer, nullable=False)
    rider_id = Column(ForeignKey("delivery_partner_profiles.id"), index=True)
    quantity = Column(Integer, nullable=False)
    status = Column(String, nullable=False, index=True)
    code = Column(String)
    expires = Column(DateTime(True))
    attempts = Column(Integer, nullable=False, default=0)


class Event(Record, Base):
    __tablename__ = "market_events"
    room = Column(String, index=True, nullable=False)
    name = Column(String, nullable=False)
    offer_id = ref("restaurant_offers")
    data = Column(JSON, nullable=False)
