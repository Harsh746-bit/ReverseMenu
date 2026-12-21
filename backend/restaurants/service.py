"""Business logic for restaurant profiles, anonymized demand inbox, and profitability."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.exceptions import NotFoundError
from backend.restaurants.demo_demands import build_demo_campus_demands
from backend.restaurants.models import RestaurantProfile
from backend.restaurants.schemas import (
    AnonymizedDemandCluster,
    ProfitabilityRequest,
    ProfitabilityResult,
    RestaurantProfileData,
    RestaurantProfileUpdateRequest,
)


def _to_profile_data(profile: RestaurantProfile, user: User) -> RestaurantProfileData:
    return RestaurantProfileData(
        id=profile.id,
        user_id=user.id,
        owner_name=user.full_name,
        email=user.email,
        restaurant_name=profile.restaurant_name,
        address=profile.address,
        cuisine_type=profile.cuisine_type,
        maximum_capacity=profile.maximum_capacity,
        verification_status=profile.verification_status,
        is_available=profile.is_available,
        is_demo=profile.is_demo,
    )


def get_restaurant_profile_by_user(db: Session, user: User) -> RestaurantProfile:
    profile = db.scalar(select(RestaurantProfile).where(RestaurantProfile.user_id == user.id))
    if profile is None:
        raise NotFoundError("Restaurant profile not found")
    return profile


def get_my_restaurant_data(db: Session, user: User) -> RestaurantProfileData:
    profile = get_restaurant_profile_by_user(db, user)
    return _to_profile_data(profile, user)


def update_my_restaurant_profile(
    db: Session, user: User, payload: RestaurantProfileUpdateRequest
) -> RestaurantProfileData:
    profile = get_restaurant_profile_by_user(db, user)
    if payload.restaurant_name is not None:
        profile.restaurant_name = payload.restaurant_name.strip()
    if payload.address is not None:
        profile.address = payload.address.strip()
    if payload.cuisine_type is not None:
        profile.cuisine_type = payload.cuisine_type.strip()
    if payload.maximum_capacity is not None:
        profile.maximum_capacity = payload.maximum_capacity
    if payload.is_available is not None:
        profile.is_available = payload.is_available
    from backend.pricing.service import snapshot, locked
    from backend.offers.models import RestaurantOffer

    db.flush()
    for oid in db.scalars(
        select(RestaurantOffer.id)
        .filter_by(restaurant_profile_id=profile.id, status="OPEN")
        .order_by(RestaurantOffer.id)
    ).all():
        snapshot(db, locked(db, oid))
    db.commit()
    db.refresh(profile)
    return _to_profile_data(profile, user)


def list_anonymized_campus_demands(dietary_tag: str | None = None) -> list[AnonymizedDemandCluster]:
    """Return 30 anonymized campus demand summaries (demo placeholder until Member 1 demands live)."""
    from backend.core.config import get_settings

    settings = get_settings()
    if settings.APP_ENV not in {"development", "test"} or not settings.DEMO_ACCOUNTS_ENABLED:
        return []
    clusters = build_demo_campus_demands()
    if dietary_tag:
        return [c for c in clusters if c.dietary_tag.lower() == dietary_tag.strip().lower()]
    return clusters


def calculate_profitability(payload: ProfitabilityRequest) -> ProfitabilityResult:
    contribution_per_meal = payload.payout_per_meal_paise - payload.variable_cost_per_meal_paise
    total_contribution = contribution_per_meal * payload.batch_quantity
    margin_percent = round((contribution_per_meal / payload.payout_per_meal_paise) * 100, 2)
    return ProfitabilityResult(
        payout_per_meal_paise=payload.payout_per_meal_paise,
        variable_cost_per_meal_paise=payload.variable_cost_per_meal_paise,
        contribution_per_meal_paise=contribution_per_meal,
        total_contribution_paise=total_contribution,
        margin_percent=margin_percent,
        is_profitable=contribution_per_meal > 0,
    )
