"""Repository queries for restaurant offers and kitchen batches."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.offers.models import KitchenBatch, OfferItem, PriceTier, RestaurantOffer


def create_offer_with_children(
    db: Session,
    offer: RestaurantOffer,
    items: list[OfferItem],
    tiers: list[PriceTier],
) -> RestaurantOffer:
    db.add(offer)
    db.flush()
    for item in items:
        item.offer_id = offer.id
        db.add(item)
    for tier in tiers:
        tier.offer_id = offer.id
        db.add(tier)
    db.flush()
    # Create an associated KitchenBatch tracker in PENDING state
    db.add(
        KitchenBatch(
            offer_id=offer.id,
            restaurant_profile_id=offer.restaurant_profile_id,
            locked_quantity=0,
            status="PENDING",
        )
    )
    from backend.notifications.events import emit

    from backend.pricing.service import locked, snapshot

    from backend.demands.models import Seat

    recipients = (
        db.scalars(select(Seat.user_id).filter_by(demand_id=offer.demand_cluster_id)).all()
        if offer.demand_cluster_id
        else []
    )
    emit(db, offer, "offer.created", users=recipients)
    db.flush()
    snapshot(db, locked(db, offer.id))
    db.commit()
    db.refresh(offer)
    return offer


def get_offer_by_id(db: Session, offer_id: int) -> RestaurantOffer | None:
    return db.scalars(select(RestaurantOffer).where(RestaurantOffer.id == offer_id)).unique().first()


def list_offers(
    db: Session,
    demand_cluster_id: int | None = None,
    campus_id: int | None = None,
    restaurant_profile_id: int | None = None,
) -> list[RestaurantOffer]:
    stmt = select(RestaurantOffer).where(RestaurantOffer.scenario.is_(None))
    if demand_cluster_id is not None:
        stmt = stmt.where(RestaurantOffer.demand_cluster_id == demand_cluster_id)
    if campus_id is not None:
        stmt = stmt.where(RestaurantOffer.campus_id == campus_id)
    if restaurant_profile_id is not None:
        stmt = stmt.where(RestaurantOffer.restaurant_profile_id == restaurant_profile_id)
    return list(db.scalars(stmt.order_by(RestaurantOffer.created_at.desc())).unique().all())


def get_kitchen_batch_by_id(db: Session, batch_id: int) -> KitchenBatch | None:
    return db.scalars(select(KitchenBatch).where(KitchenBatch.id == batch_id)).unique().first()


def list_kitchen_batches_for_restaurant(db: Session, restaurant_profile_id: int) -> list[KitchenBatch]:
    return list(
        db.scalars(
            select(KitchenBatch)
            .where(KitchenBatch.restaurant_profile_id == restaurant_profile_id)
            .order_by(KitchenBatch.updated_at.desc())
        )
        .unique()
        .all()
    )
