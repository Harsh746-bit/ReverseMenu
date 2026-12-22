"""Pydantic schemas for restaurant offers, pricing tiers, ranking, and kitchen prep."""

from datetime import datetime
from typing import Literal

from pydantic import AwareDatetime, BaseModel, Field, model_validator


class OfferItemInput(BaseModel):
    item_name: str = Field(min_length=1, max_length=120)
    quantity_per_meal: int = Field(ge=1, le=50)
    unit: str = Field(default="pcs", min_length=1, max_length=32)


class OfferItemOut(OfferItemInput):
    id: int


class PriceTierInput(BaseModel):
    minimum_quantity: int = Field(ge=1, le=5000)
    unit_price_paise: int = Field(gt=0)


class PriceTierOut(PriceTierInput):
    id: int


class OfferCreateRequest(BaseModel):
    campus_id: int = Field(ge=1)
    demand_cluster_id: int | None = Field(default=None, ge=1)
    title: str = Field(min_length=3, max_length=200)
    description: str = Field(default="", max_length=1000)
    dietary_tag: str = Field(default="Vegetarian", min_length=2, max_length=64)
    reference_price_paise: int = Field(gt=0)
    maximum_capacity: int = Field(ge=1, le=5000)
    minimum_quantity: int = Field(default=10, ge=1, le=5000)
    prep_time_minutes: int = Field(default=35, ge=5, le=240)
    closes_at: AwareDatetime
    collection_point_id: int | None = None
    delivery_start: AwareDatetime | None = None
    delivery_end: AwareDatetime | None = None
    items: list[OfferItemInput] = Field(min_length=1)
    tiers: list[PriceTierInput] = Field(min_length=1)

    @model_validator(mode="after")
    def validate_tiers_and_capacity(self) -> "OfferCreateRequest":
        sorted_tiers = sorted(self.tiers, key=lambda t: t.minimum_quantity)
        if sorted_tiers != self.tiers or sorted_tiers[0].minimum_quantity != self.minimum_quantity:
            raise ValueError("Tiers must start at the offer minimum and increase.")
        seen_quantities: set[int] = set()
        for idx, tier in enumerate(sorted_tiers):
            if tier.minimum_quantity in seen_quantities:
                raise ValueError("Duplicate minimum_quantity in pricing tiers.")
            seen_quantities.add(tier.minimum_quantity)
            if tier.minimum_quantity > self.maximum_capacity:
                raise ValueError("Tier minimum_quantity cannot exceed maximum_capacity.")
            if idx > 0 and tier.unit_price_paise >= sorted_tiers[idx - 1].unit_price_paise:
                raise ValueError(
                    "Pricing tiers must strictly decrease in unit_price_paise as minimum_quantity increases."
                )
        return self


class OfferUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=1000)
    maximum_capacity: int | None = Field(default=None, ge=1, le=5000)
    prep_time_minutes: int | None = Field(default=None, ge=5, le=240)
    closes_at: AwareDatetime | None = None
    status: Literal["DRAFT", "OPEN", "CANCELLED"] | None = None
    tiers: list[PriceTierInput] | None = None


class OfferOut(BaseModel):
    id: int
    restaurant_profile_id: int
    restaurant_name: str
    campus_id: int
    demand_cluster_id: int | None = None
    title: str
    description: str
    dietary_tag: str
    reference_price_paise: int
    maximum_capacity: int
    minimum_quantity: int
    prep_time_minutes: int
    closes_at: datetime
    collection_point_id: int | None = None
    delivery_start: datetime | None = None
    delivery_end: datetime | None = None
    status: str
    version: int
    is_demo: bool
    ranking_score: float
    is_demo_rating: bool = True
    items: list[OfferItemOut]
    tiers: list[PriceTierOut]
    created_at: datetime
    updated_at: datetime


KitchenStatusValue = Literal["PENDING", "PREPARING", "READY_FOR_PICKUP", "HANDED_OVER"]


class KitchenBatchStatusUpdate(BaseModel):
    status: KitchenStatusValue
    notes: str | None = Field(default=None, max_length=500)


class KitchenPrepItem(BaseModel):
    item_name: str
    quantity_per_meal: int
    total_required: int
    unit: str


class KitchenBatchOut(BaseModel):
    payout_paise: int | None = None
    contribution_paise: int | None = None
    gross_paise: int | None = None
    id: int
    offer_id: int
    offer_title: str
    offer_status: str
    is_confirmed: bool
    restaurant_profile_id: int
    locked_quantity: int
    status: str
    notes: str | None = None
    prep_breakdown: list[KitchenPrepItem]
    updated_at: datetime
