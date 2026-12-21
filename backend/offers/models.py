"""ORM models for restaurant offers, items, pricing tiers, and kitchen batches (Member 2)."""

from datetime import datetime, timezone

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class RestaurantOffer(Base):
    __tablename__ = "restaurant_offers"
    __table_args__ = (
        CheckConstraint("reference_price_paise > 0", name="ck_offer_ref_price_positive"),
        CheckConstraint("maximum_capacity > 0", name="ck_offer_max_capacity_positive"),
        CheckConstraint("minimum_quantity > 0", name="ck_offer_min_qty_positive"),
        CheckConstraint("prep_time_minutes > 0", name="ck_offer_prep_time_positive"),
        Index("ix_restaurant_offers_restaurant_id", "restaurant_profile_id"),
        Index("ix_restaurant_offers_campus_status", "campus_id", "status"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    restaurant_profile_id: Mapped[int] = mapped_column(
        ForeignKey("restaurant_profiles.id", ondelete="CASCADE"), nullable=False
    )
    campus_id: Mapped[int] = mapped_column(ForeignKey("campuses.id", ondelete="RESTRICT"), nullable=False)
    demand_cluster_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    dietary_tag: Mapped[str] = mapped_column(String(64), nullable=False, default="Vegetarian")
    reference_price_paise: Mapped[int] = mapped_column(Integer, nullable=False)
    maximum_capacity: Mapped[int] = mapped_column(Integer, nullable=False)
    minimum_quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=10)
    prep_time_minutes: Mapped[int] = mapped_column(Integer, nullable=False, default=35)
    collection_point_id: Mapped[int | None] = mapped_column(ForeignKey("collection_points.id"))
    delivery_start: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    delivery_end: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    scenario: Mapped[str | None] = mapped_column(String(80), unique=True)
    closes_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="OPEN")
    version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    restaurant_profile = relationship("RestaurantProfile", lazy="joined")
    items: Mapped[list["OfferItem"]] = relationship(
        back_populates="offer", cascade="all, delete-orphan", lazy="joined"
    )
    tiers: Mapped[list["PriceTier"]] = relationship(
        back_populates="offer",
        cascade="all, delete-orphan",
        order_by="PriceTier.minimum_quantity.asc()",
        lazy="joined",
    )


class OfferItem(Base):
    __tablename__ = "offer_items"
    __table_args__ = (
        CheckConstraint("quantity_per_meal > 0", name="ck_offer_item_qty_positive"),
        Index("ix_offer_items_offer_id", "offer_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("restaurant_offers.id", ondelete="CASCADE"), nullable=False)
    item_name: Mapped[str] = mapped_column(String(120), nullable=False)
    quantity_per_meal: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    unit: Mapped[str] = mapped_column(String(32), nullable=False, default="pcs")

    offer: Mapped["RestaurantOffer"] = relationship(back_populates="items")


class PriceTier(Base):
    __tablename__ = "price_tiers"
    __table_args__ = (
        UniqueConstraint("offer_id", "minimum_quantity", name="uq_price_tiers_offer_min_qty"),
        CheckConstraint("minimum_quantity > 0", name="ck_price_tier_min_qty_positive"),
        CheckConstraint("unit_price_paise > 0", name="ck_price_tier_unit_price_positive"),
        Index("ix_price_tiers_offer_id", "offer_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(ForeignKey("restaurant_offers.id", ondelete="CASCADE"), nullable=False)
    minimum_quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    unit_price_paise: Mapped[int] = mapped_column(Integer, nullable=False)

    offer: Mapped["RestaurantOffer"] = relationship(back_populates="tiers")


class KitchenBatch(Base):
    __tablename__ = "kitchen_batches"
    __table_args__ = (
        CheckConstraint("locked_quantity >= 0", name="ck_kitchen_batch_qty_non_negative"),
        Index("ix_kitchen_batches_restaurant_id", "restaurant_profile_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    offer_id: Mapped[int] = mapped_column(
        ForeignKey("restaurant_offers.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    restaurant_profile_id: Mapped[int] = mapped_column(
        ForeignKey("restaurant_profiles.id", ondelete="CASCADE"), nullable=False
    )
    locked_quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="PENDING")
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    offer = relationship("RestaurantOffer", lazy="joined")
