"""Restaurant marketplace tables: offers, items, price tiers, kitchen batches, forecasts.

Revision ID: 20261221_0002
Revises: 20261221_0001
Create Date: 2026-12-21 06:20:00+00:00
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "20261221_0002"
down_revision: Union[str, None] = "20261221_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "restaurant_offers",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("restaurant_profile_id", sa.Integer(), nullable=False),
        sa.Column("campus_id", sa.Integer(), nullable=False),
        sa.Column("demand_cluster_id", sa.Integer(), nullable=True),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("dietary_tag", sa.String(length=64), nullable=False),
        sa.Column("reference_price_paise", sa.Integer(), nullable=False),
        sa.Column("maximum_capacity", sa.Integer(), nullable=False),
        sa.Column("minimum_quantity", sa.Integer(), nullable=False),
        sa.Column("prep_time_minutes", sa.Integer(), nullable=False),
        sa.Column("closes_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("version", sa.Integer(), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("reference_price_paise > 0", name="ck_offer_ref_price_positive"),
        sa.CheckConstraint("maximum_capacity > 0", name="ck_offer_max_capacity_positive"),
        sa.CheckConstraint("minimum_quantity > 0", name="ck_offer_min_qty_positive"),
        sa.CheckConstraint("prep_time_minutes > 0", name="ck_offer_prep_time_positive"),
        sa.ForeignKeyConstraint(["campus_id"], ["campuses.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["restaurant_profile_id"], ["restaurant_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_restaurant_offers_campus_status", "restaurant_offers", ["campus_id", "status"], unique=False)
    op.create_index("ix_restaurant_offers_restaurant_id", "restaurant_offers", ["restaurant_profile_id"], unique=False)

    op.create_table(
        "offer_items",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("offer_id", sa.Integer(), nullable=False),
        sa.Column("item_name", sa.String(length=120), nullable=False),
        sa.Column("quantity_per_meal", sa.Integer(), nullable=False),
        sa.Column("unit", sa.String(length=32), nullable=False),
        sa.CheckConstraint("quantity_per_meal > 0", name="ck_offer_item_qty_positive"),
        sa.ForeignKeyConstraint(["offer_id"], ["restaurant_offers.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_offer_items_offer_id", "offer_items", ["offer_id"], unique=False)

    op.create_table(
        "price_tiers",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("offer_id", sa.Integer(), nullable=False),
        sa.Column("minimum_quantity", sa.Integer(), nullable=False),
        sa.Column("unit_price_paise", sa.Integer(), nullable=False),
        sa.CheckConstraint("minimum_quantity > 0", name="ck_price_tier_min_qty_positive"),
        sa.CheckConstraint("unit_price_paise > 0", name="ck_price_tier_unit_price_positive"),
        sa.ForeignKeyConstraint(["offer_id"], ["restaurant_offers.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("offer_id", "minimum_quantity", name="uq_price_tiers_offer_min_qty"),
    )
    op.create_index("ix_price_tiers_offer_id", "price_tiers", ["offer_id"], unique=False)

    op.create_table(
        "kitchen_batches",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("offer_id", sa.Integer(), nullable=False),
        sa.Column("restaurant_profile_id", sa.Integer(), nullable=False),
        sa.Column("locked_quantity", sa.Integer(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("locked_quantity >= 0", name="ck_kitchen_batch_qty_non_negative"),
        sa.ForeignKeyConstraint(["offer_id"], ["restaurant_offers.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["restaurant_profile_id"], ["restaurant_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("offer_id"),
    )
    op.create_index("ix_kitchen_batches_restaurant_id", "kitchen_batches", ["restaurant_profile_id"], unique=False)

    op.create_table(
        "demand_forecasts",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("campus_id", sa.Integer(), nullable=False),
        sa.Column("restaurant_profile_id", sa.Integer(), nullable=False),
        sa.Column("forecast_date", sa.Date(), nullable=False),
        sa.Column("meal_window", sa.String(length=32), nullable=False),
        sa.Column("predicted_meals", sa.Integer(), nullable=False),
        sa.Column("historical_avg_meals", sa.Integer(), nullable=False),
        sa.Column("confidence_score", sa.Numeric(precision=4, scale=2), nullable=False),
        sa.Column("is_demo", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["campus_id"], ["campuses.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["restaurant_profile_id"], ["restaurant_profiles.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_demand_forecasts_restaurant_date",
        "demand_forecasts",
        ["restaurant_profile_id", "forecast_date"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_demand_forecasts_restaurant_date", table_name="demand_forecasts")
    op.drop_table("demand_forecasts")
    op.drop_index("ix_kitchen_batches_restaurant_id", table_name="kitchen_batches")
    op.drop_table("kitchen_batches")
    op.drop_index("ix_price_tiers_offer_id", table_name="price_tiers")
    op.drop_table("price_tiers")
    op.drop_index("ix_offer_items_offer_id", table_name="offer_items")
    op.drop_table("offer_items")
    op.drop_index("ix_restaurant_offers_restaurant_id", table_name="restaurant_offers")
    op.drop_index("ix_restaurant_offers_campus_status", table_name="restaurant_offers")
    op.drop_table("restaurant_offers")
