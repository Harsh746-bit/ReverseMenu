"""Business logic for offers, descending price tiers, ranking, and kitchen prep."""

from datetime import timedelta
from sqlalchemy import select
from backend.pricing.service import check, locked, snapshot, active
from backend.notifications.events import emit
from backend.core.models import CollectionPoint
from backend.offers.models import utcnow
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.exceptions import AppException, AuthorizationError, NotFoundError
from backend.core.models import Campus
from backend.offers.models import KitchenBatch, OfferItem, PriceTier, RestaurantOffer
from backend.offers.repository import (
    create_offer_with_children,
    get_kitchen_batch_by_id,
    get_offer_by_id,
    list_kitchen_batches_for_restaurant,
    list_offers,
)
from backend.offers.schemas import (
    KitchenBatchOut,
    KitchenBatchStatusUpdate,
    KitchenPrepItem,
    OfferCreateRequest,
    OfferItemOut,
    OfferOut,
    OfferUpdateRequest,
    PriceTierOut,
)
from backend.restaurants.service import get_restaurant_profile_by_user


_ALLOWED_KITCHEN_TRANSITIONS: dict[str, set[str]] = {
    "PENDING": {"PREPARING"},
    "PREPARING": {"READY_FOR_PICKUP"},
    "READY_FOR_PICKUP": {"HANDED_OVER"},
    "HANDED_OVER": set(),
}


def compute_offer_ranking_score(offer: RestaurantOffer) -> float:
    """Rank offers using affordability (35%), rating (25%), reliability (20%), prep (10%), fit (10%)."""
    lowest_price = min((t.unit_price_paise for t in offer.tiers), default=offer.reference_price_paise)
    affordability = max(
        0.0, min(1.0, (offer.reference_price_paise - lowest_price) / offer.reference_price_paise + 0.5)
    )
    demo_rating = 0.88  # Clearly labelled demo rating in Phase 02
    demo_reliability = 0.90
    prep_score = max(0.2, min(1.0, 1.0 - (offer.prep_time_minutes - 15) / 120.0))
    meal_fit = 1.0 if offer.items else 0.7
    score = (
        0.35 * affordability
        + 0.25 * demo_rating
        + 0.20 * demo_reliability
        + 0.10 * prep_score
        + 0.10 * meal_fit
    )
    return round(score * 100, 2)


def _to_offer_out(offer: RestaurantOffer) -> OfferOut:
    return OfferOut(
        id=offer.id,
        restaurant_profile_id=offer.restaurant_profile_id,
        restaurant_name=offer.restaurant_profile.restaurant_name,
        campus_id=offer.campus_id,
        demand_cluster_id=offer.demand_cluster_id,
        title=offer.title,
        description=offer.description,
        dietary_tag=offer.dietary_tag,
        reference_price_paise=offer.reference_price_paise,
        maximum_capacity=offer.maximum_capacity,
        minimum_quantity=offer.minimum_quantity,
        prep_time_minutes=offer.prep_time_minutes,
        closes_at=offer.closes_at,
        collection_point_id=offer.collection_point_id,
        delivery_start=offer.delivery_start,
        delivery_end=offer.delivery_end,
        status=offer.status,
        version=offer.version,
        is_demo=offer.is_demo,
        ranking_score=compute_offer_ranking_score(offer),
        is_demo_rating=True,
        items=[
            OfferItemOut(
                id=item.id,
                item_name=item.item_name,
                quantity_per_meal=item.quantity_per_meal,
                unit=item.unit,
            )
            for item in offer.items
        ],
        tiers=[
            PriceTierOut(
                id=tier.id,
                minimum_quantity=tier.minimum_quantity,
                unit_price_paise=tier.unit_price_paise,
            )
            for tier in sorted(offer.tiers, key=lambda t: t.minimum_quantity)
        ],
        created_at=offer.created_at,
        updated_at=offer.updated_at,
    )


def create_offer(db: Session, user: User, payload: OfferCreateRequest) -> OfferOut:
    profile = get_restaurant_profile_by_user(db, user)
    campus = db.scalar(select(Campus).where(Campus.id == payload.campus_id))
    if campus is None:
        raise NotFoundError("Campus not found")
    if payload.maximum_capacity > profile.maximum_capacity:
        raise AppException(
            code="CAPACITY_EXCEEDED",
            message=f"Offer capacity ({payload.maximum_capacity}) cannot exceed restaurant capacity ({profile.maximum_capacity}).",
            status_code=400,
        )

    points = select(CollectionPoint).filter_by(campus_id=campus.id, is_active=True)
    if payload.collection_point_id:
        points = points.filter_by(id=payload.collection_point_id)
    point = db.scalar(points.order_by(CollectionPoint.id))
    earliest = payload.closes_at + timedelta(minutes=payload.prep_time_minutes)
    start = payload.delivery_start or earliest
    end = payload.delivery_end or start + timedelta(minutes=60)
    check(
        profile.verification_status == "VERIFIED"
        and profile.is_available
        and point
        and campus.is_active
        and utcnow() < payload.closes_at
        and earliest <= start < end,
        "Check availability, deadline, collection point and delivery window.",
    )
    if payload.demand_cluster_id:
        from backend.demands.models import Demand, Seat

        d = db.get(Demand, payload.demand_cluster_id)
        if d:
            check(
                db.scalar(select(Seat.user_id).filter_by(demand_id=d.id))
                and d.campus_id == campus.id
                and d.point_id == point.id
                and campus.is_demo == profile.is_demo
                and d.diet == payload.dietary_tag
                and d.start <= start < end <= d.end
                and d.components == [i.model_dump() for i in payload.items],
                "Match the campus, pickup point, delivery window, diet and quantities requested.",
            )
        else:
            from backend.restaurants.service import list_anonymized_campus_demands

            check(
                profile.is_demo
                and any(
                    x.demand_cluster_id == payload.demand_cluster_id for x in list_anonymized_campus_demands()
                ),
                "Unknown request.",
            )
    offer = RestaurantOffer(
        delivery_start=start,
        delivery_end=end,
        collection_point_id=point.id,
        restaurant_profile_id=profile.id,
        campus_id=payload.campus_id,
        demand_cluster_id=payload.demand_cluster_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        dietary_tag=payload.dietary_tag.strip(),
        reference_price_paise=payload.reference_price_paise,
        maximum_capacity=payload.maximum_capacity,
        minimum_quantity=payload.minimum_quantity,
        prep_time_minutes=payload.prep_time_minutes,
        closes_at=payload.closes_at,
        status="OPEN",
        is_demo=profile.is_demo,
    )
    items = [
        OfferItem(
            item_name=i.item_name.strip(),
            quantity_per_meal=i.quantity_per_meal,
            unit=i.unit.strip(),
        )
        for i in payload.items
    ]
    tiers = [
        PriceTier(minimum_quantity=t.minimum_quantity, unit_price_paise=t.unit_price_paise)
        for t in sorted(payload.tiers, key=lambda x: x.minimum_quantity)
    ]
    created = create_offer_with_children(db, offer, items, tiers)
    return _to_offer_out(created)


def list_ranked_offers(
    db: Session,
    demand_id: int | None = None,
    campus_id: int | None = None,
    mine_only_user: User | None = None,
) -> list[OfferOut]:
    restaurant_profile_id: int | None = None
    if mine_only_user is not None:
        restaurant_profile_id = get_restaurant_profile_by_user(db, mine_only_user).id
    offers = list_offers(
        db,
        demand_cluster_id=demand_id,
        campus_id=campus_id,
        restaurant_profile_id=restaurant_profile_id,
    )
    out = [_to_offer_out(o) for o in offers]
    out.sort(key=lambda item: item.ranking_score, reverse=True)
    return out


def get_offer_detail(db: Session, offer_id: int) -> OfferOut:
    offer = get_offer_by_id(db, offer_id)
    if offer is None:
        raise NotFoundError("Offer not found")
    return _to_offer_out(offer)


def update_offer(db: Session, user: User, offer_id: int, payload: OfferUpdateRequest) -> OfferOut:
    profile = get_restaurant_profile_by_user(db, user)
    offer = locked(db, offer_id)
    if offer.restaurant_profile_id != profile.id:
        raise AuthorizationError("You do not have permission to modify another restaurant's offer.")
    if offer.status in {"LOCKED", "COMPLETED"}:
        raise AppException(
            code="OFFER_LOCKED",
            message="Cannot modify an offer once its batch has been locked or completed.",
            status_code=400,
        )

    check(
        not offer.scenario and offer.status != "CANCELLED" and offer.closes_at > utcnow(),
        "Offer closed or managed in the demonstration console.",
    )
    snapshot(db, offer)
    check(
        not active(db, offer.id) or payload.model_dump(exclude_none=True) == {"status": "CANCELLED"},
        "Withdraw or cancel existing commitments before changing terms.",
    )
    if payload.title is not None:
        offer.title = payload.title.strip()
    if payload.description is not None:
        offer.description = payload.description.strip()
    if payload.maximum_capacity is not None:
        if payload.maximum_capacity > profile.maximum_capacity:
            raise AppException(
                code="CAPACITY_EXCEEDED",
                message="Offer capacity cannot exceed restaurant maximum capacity.",
                status_code=400,
            )
        offer.maximum_capacity = payload.maximum_capacity
    if payload.prep_time_minutes is not None:
        offer.prep_time_minutes = payload.prep_time_minutes
    if payload.closes_at is not None:
        offer.closes_at = payload.closes_at
    if payload.status is not None:
        offer.status = payload.status
    if payload.tiers is not None:
        sorted_tiers = sorted(payload.tiers, key=lambda t: t.minimum_quantity)
        check(
            sorted_tiers
            and sorted_tiers == payload.tiers
            and len({t.minimum_quantity for t in sorted_tiers}) == len(sorted_tiers),
            "Invalid tier order.",
        )
        offer.minimum_quantity = sorted_tiers[0].minimum_quantity
        for idx, tier in enumerate(sorted_tiers):
            if tier.minimum_quantity > offer.maximum_capacity:
                raise AppException(
                    code="INVALID_TIERS",
                    message="Tier minimum_quantity cannot exceed offer maximum_capacity.",
                    status_code=400,
                )
            if idx > 0 and tier.unit_price_paise >= sorted_tiers[idx - 1].unit_price_paise:
                raise AppException(
                    code="INVALID_TIERS",
                    message="Pricing tiers must strictly decrease in price as quantity increases.",
                    status_code=400,
                )
        offer.tiers.clear()
        db.flush()
        for tier in sorted_tiers:
            offer.tiers.append(
                PriceTier(minimum_quantity=tier.minimum_quantity, unit_price_paise=tier.unit_price_paise)
            )

    check(
        offer.closes_at > utcnow() and offer.tiers[-1].minimum_quantity <= offer.maximum_capacity,
        "Invalid closing time or capacity.",
    )
    if offer.delivery_start:
        check(
            offer.closes_at + timedelta(minutes=offer.prep_time_minutes) <= offer.delivery_start,
            "Insufficient preparation time.",
        )
    offer.version += 1
    snapshot(db, offer)
    emit(db, offer, "offer.updated")
    db.commit()
    db.refresh(offer)
    return _to_offer_out(offer)


def _to_kitchen_batch_out(batch: KitchenBatch) -> KitchenBatchOut:
    qty = batch.locked_quantity
    is_confirmed = batch.offer.status in {"LOCKED", "COMPLETED"} and qty > 0
    prep_items = [
        KitchenPrepItem(
            item_name=item.item_name,
            quantity_per_meal=item.quantity_per_meal,
            total_required=qty * item.quantity_per_meal,
            unit=item.unit,
        )
        for item in batch.offer.items
    ]
    return KitchenBatchOut(
        id=batch.id,
        offer_id=batch.offer_id,
        offer_title=batch.offer.title,
        offer_status=batch.offer.status,
        is_confirmed=is_confirmed,
        restaurant_profile_id=batch.restaurant_profile_id,
        locked_quantity=qty,
        status=batch.status,
        notes=batch.notes,
        prep_breakdown=prep_items,
        updated_at=batch.updated_at,
    )


def list_my_kitchen_batches(db: Session, user: User) -> list[KitchenBatchOut]:
    profile = get_restaurant_profile_by_user(db, user)
    batches = list_kitchen_batches_for_restaurant(db, profile.id)
    from backend.orders.models import Settlement

    result = [
        _to_kitchen_batch_out(b) for b in batches if not (b.offer.scenario or "").startswith("archive-")
    ]
    settled = {
        s.batch_id: s
        for s in db.scalars(select(Settlement).where(Settlement.batch_id.in_([b.offer_id for b in result])))
    }
    for row in result:
        if s := settled.get(row.offer_id):
            row.payout_paise = s.payout
            row.contribution_paise = s.contribution
            row.gross_paise = s.gross
    return result


def update_kitchen_batch_status(
    db: Session, user: User, batch_id: int, payload: KitchenBatchStatusUpdate
) -> KitchenBatchOut:
    profile = get_restaurant_profile_by_user(db, user)
    batch = get_kitchen_batch_by_id(db, batch_id)
    if batch is None:
        raise NotFoundError("Kitchen batch not found")
    if batch.restaurant_profile_id != profile.id:
        raise AuthorizationError("You do not have permission to update another restaurant's kitchen batch.")

    from backend.orders.models import Batch
    from backend.orders.service import advance

    o = locked(db, batch.offer_id)
    db.refresh(batch)
    b = db.get(Batch, o.id)
    if (
        not b
        or b.status not in {"PAYMENT_CONFIRMED", "PREPARING", "READY_FOR_PICKUP"}
        or b.quantity != batch.locked_quantity
        or o.status != "LOCKED"
        or b.quantity <= 0
    ):
        raise AppException(
            code="BATCH_NOT_CONFIRMED",
            message=(
                "Food preparation is blocked until the offer batch is locked and confirmed "
                "with eligible student orders."
            ),
            status_code=400,
        )

    allowed = _ALLOWED_KITCHEN_TRANSITIONS.get(batch.status, set())
    if payload.status not in allowed:
        raise AppException(
            code="INVALID_KITCHEN_TRANSITION",
            message=f"Cannot transition kitchen batch from {batch.status} to {payload.status}.",
            status_code=400,
        )

    if payload.status == "HANDED_OVER":
        raise AppException("PICKUP_REQUIRED", "The assigned rider must verify pickup.")
    advance(
        db,
        o,
        b,
        payload.status,
        "preparation.started" if payload.status == "PREPARING" else "preparation.completed",
    )
    batch.status = payload.status
    if payload.notes is not None:
        batch.notes = payload.notes.strip()
    db.commit()
    db.refresh(batch)
    return _to_kitchen_batch_out(batch)
