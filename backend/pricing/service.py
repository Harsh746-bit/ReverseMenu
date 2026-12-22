from datetime import timedelta
from sqlalchemy import select
from backend.core.exceptions import AppException, NotFoundError
from backend.core.models import CollectionPoint
from backend.offers.models import RestaurantOffer, utcnow
from backend.restaurants.models import RestaurantProfile
from backend.commitments.models import ACTIVE, Commitment
from backend.orders.models import Quote, Batch
from backend.notifications.events import emit
from backend.pricing.algorithm import allocate


def check(condition, message, code="CONFLICT"):
    if not condition:
        raise AppException(code, message, 409)


def locked(db, oid):
    # Serialize profile changes before offer changes. Load joined children AFTER waiting.
    rid = db.scalar(select(RestaurantOffer.restaurant_profile_id).where(RestaurantOffer.id == oid))
    if not rid:
        raise NotFoundError()
    # FOR NO KEY UPDATE serializes writers but permits concurrent foreign-key checks.
    db.scalar(select(RestaurantProfile.id).where(RestaurantProfile.id == rid).with_for_update(key_share=True))
    db.scalar(select(RestaurantOffer.id).where(RestaurantOffer.id == oid).with_for_update())
    return db.get(RestaurantOffer, oid, populate_existing=True)


def route(db, o):
    cp = db.get(CollectionPoint, o.collection_point_id) if o.collection_point_id else None
    return cp if cp and cp.campus_id == o.campus_id and cp.is_active and cp.campus.is_active else None


def valid(db, o):
    r = o.restaurant_profile
    return (
        o.status == "OPEN"
        and r.is_available
        and r.user.is_active
        and r.verification_status == "VERIFIED"
        and r.maximum_capacity > 0
        and o.items
        and o.delivery_start
        and o.delivery_end
        and o.closes_at + timedelta(minutes=o.prep_time_minutes) <= o.delivery_start < o.delivery_end
        and route(db, o)
    )


def active(db, oid):
    return list(
        db.scalars(
            select(Commitment)
            .where(Commitment.offer_id == oid, Commitment.status.in_(ACTIVE))
            .order_by(Commitment.id)
        )
    )


def record(db, o, data):
    last = db.scalar(select(Quote).where(Quote.offer_id == o.id).order_by(Quote.version.desc()).limit(1))
    if last and last.snapshot == data:
        return dict(data, version=last.version)
    version = last.version + 1 if last else 1
    db.add(Quote(offer_id=o.id, version=version, snapshot=data))
    db.flush()
    result = dict(data, version=version)
    emit(db, o, "price.updated", result, users=[] if o.scenario else [c.student_id for c in active(db, o.id)])
    return result


def overlapping(o):
    # Half-open kitchen reservation from cutoff through the end of delivery.
    return (
        RestaurantOffer.restaurant_profile_id == o.restaurant_profile_id,
        RestaurantOffer.id != o.id,
        RestaurantOffer.scenario.is_(None),
        RestaurantOffer.is_demo == o.is_demo,
        RestaurantOffer.closes_at < o.delivery_end,
        RestaurantOffer.delivery_end > o.closes_at,
    )


def remaining_capacity(db, o):
    """The caller holds the profile lock. Count peak simultaneous reservations."""
    limit = o.restaurant_profile.maximum_capacity
    if o.scenario or not o.delivery_end:
        return min(limit, o.maximum_capacity)
    reservations = db.execute(
        select(RestaurantOffer.closes_at, RestaurantOffer.delivery_end, Batch.quantity)
        .join(Batch, Batch.id == RestaurantOffer.id)
        .where(*overlapping(o), Batch.status.not_in(("CANCELLED", "MINIMUM_NOT_REACHED")))
    )
    changes = []
    for start, end, meals in reservations:
        changes.extend([(max(o.closes_at, start), meals), (min(o.delivery_end, end), -meals)])
    peak = used = 0
    for _, delta in sorted(changes):
        used += delta
        peak = max(peak, used)
    return max(0, min(o.maximum_capacity, limit - peak))


def refresh_neighbors(db, o):
    if o.scenario or not o.delivery_end:
        return
    db.flush()
    ids = db.scalars(
        select(RestaurantOffer.id)
        .where(*overlapping(o), RestaurantOffer.status == "OPEN")
        .order_by(RestaurantOffer.id)
    ).all()
    for oid in ids:
        snapshot(db, locked(db, oid))


def snapshot(db, o, closing=False):
    db.flush()
    if db.get(Batch, o.id):
        last = db.scalar(select(Quote).where(Quote.offer_id == o.id).order_by(Quote.version.desc()).limit(1))
        return dict(last.snapshot, version=last.version)
    deadline = o.closes_at
    now = deadline if closing else utcnow()
    enabled = bool(valid(db, o)) and (closing or now < deadline)
    rows = []
    for c in active(db, o.id):
        if c.offer_version != o.version or o.status == "CANCELLED":
            c.status = "CANCELLED"
        elif c.expires_at <= now and c.expires_at < deadline:
            c.status = "EXPIRED"
        else:
            rows.append(c)
    tiers = [(t.minimum_quantity, t.unit_price_paise) for t in o.tiers]
    remaining = remaining_capacity(db, o) if enabled else 0
    try:
        result = allocate(tiers, o.maximum_capacity, rows if enabled else [], remaining=remaining)
    except ValueError as exc:
        raise AppException("INVALID_TIERS", str(exc)) from exc
    for c in rows:
        status = (
            "ELIGIBLE"
            if c.id in result.ids
            else (
                "WAITLISTED"
                if result.price and c.max_unit_price_paise >= result.price
                else "PENDING_THRESHOLD"
            )
        )
        if c.status != status:
            c.status = status
            emit(db, o, "commitment.updated", users=[c.student_id], public=False)
    state = "OPEN" if enabled else ("CLOSED" if now >= deadline else "UNAVAILABLE")
    if enabled and remaining < tiers[0][0]:
        state = "CAPACITY_UNAVAILABLE"
    data = dict(
        available_capacity=remaining,
        offer_id=o.id,
        status=state,
        current_unit_price_paise=result.price,
        eligible_meals=result.meals,
        waiting_meals=sum(c.quantity for c in rows) - result.meals,
        maximum_capacity=o.maximum_capacity,
        next_threshold=result.threshold if enabled else None,
        next_unit_price_paise=result.next_price if enabled else None,
        additional_eligible_meals_needed=result.needed if enabled else None,
    )
    db.flush()
    return data if closing else record(db, o, data)
