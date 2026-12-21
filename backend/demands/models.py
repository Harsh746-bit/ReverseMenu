"""Campus requests, private participation and order-level pickup records."""

from sqlalchemy import (
    JSON,
    Column,
    DateTime,
    ForeignKey,
    Identity,
    Integer,
    String,
    UniqueConstraint,
)

from backend.core.database import Base
from backend.offers.models import utcnow


class Demand(Base):
    __tablename__ = "meal_demands"
    id = Column(Integer, Identity(start=1000000), primary_key=True)
    campus_id = Column(ForeignKey("campuses.id"), nullable=False, index=True)
    point_id = Column(ForeignKey("collection_points.id"), nullable=False)
    title = Column(String(100), nullable=False)
    diet = Column(String(40), nullable=False)
    components = Column(JSON, nullable=False)
    start = Column(DateTime(timezone=True), nullable=False)
    end = Column(DateTime(timezone=True), nullable=False)
    closes_at = Column(DateTime(timezone=True), nullable=False, index=True)
    created_at = Column(DateTime(timezone=True), nullable=False, default=utcnow)


class Seat(Base):
    __tablename__ = "demand_members"
    demand_id = Column(ForeignKey("meal_demands.id"), primary_key=True)
    user_id = Column(ForeignKey("users.id"), primary_key=True)
    quantity = Column(Integer, nullable=False)
    cap = Column(Integer, nullable=False)


class Bookmark(Base):
    __tablename__ = "student_bookmarks"
    user_id = Column(ForeignKey("users.id"), primary_key=True)
    kind = Column(String(12), primary_key=True)
    target = Column(Integer, primary_key=True)


class Parcel(Base):
    __tablename__ = "order_parcels"
    __table_args__ = (UniqueConstraint("trip_id", "order_id"),)
    id = Column(Integer, primary_key=True)
    trip_id = Column(ForeignKey("delivery_trips.id"), nullable=False)
    order_id = Column(ForeignKey("orders.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    code = Column(String(8))
    expires = Column(DateTime(timezone=True))
    attempts = Column(Integer, default=0, nullable=False)
    collected_at = Column(DateTime(timezone=True))
