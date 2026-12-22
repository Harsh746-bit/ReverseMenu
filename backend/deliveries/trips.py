"""One route per compatible restaurant, window and collection point (offer)."""

from datetime import timedelta
from secrets import compare_digest, randbelow
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select

from backend.admin.demo import enabled
from backend.core.constants import RoleName as R
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.exceptions import AuthorizationError, NotFoundError
from backend.core.schemas import SuccessResponse
from backend.deliveries.models import DeliveryPartnerProfile as Rider
from backend.demands.models import Parcel
from backend.notifications.events import emit
from backend.offers.models import RestaurantOffer, utcnow
from backend.orders.models import Batch, Order, Trip
from backend.orders.service import advance, kitchen
from backend.pricing.service import check, locked

router = APIRouter(prefix="/deliveries", tags=["Delivery"])
csrf = [Depends(verify_csrf)]
rider = Depends(require_roles(R.DELIVERY))
admin = Depends(require_roles(R.ADMIN))
flow = [
    "ASSIGNED",
    "ACCEPTED",
    "ARRIVED_AT_RESTAURANT",
    "PICKED_UP",
    "OUT_FOR_DELIVERY",
    "ARRIVED_AT_CAMPUS",
    "DELIVERED",
]


def profile(db, uid):
    r = db.scalars(select(Rider).where(Rider.user_id == uid).with_for_update(of=Rider)).unique().first()
    if not r or r.verification_status != "VERIFIED":
        raise AuthorizationError()
    return r


def free(db, r):
    check(
        r.availability_status == "AVAILABLE"
        and not db.scalar(
            select(Trip.id).where(Trip.rider_id == r.id, Trip.status.not_in(["DELIVERED", "CANCELLED"]))
        ),
        "Finish your current trip and go online.",
    )


def describe(db, t):
    b = db.get(Batch, t.batch_id)
    o = db.get(RestaurantOffer, t.batch_id)
    return dict(
        id=t.id,
        batch_id=b.id,
        sequence=t.sequence,
        status=t.status,
        quantity=t.quantity,
        pickup=b.terms["pickup"],
        destination=b.terms["destination"],
        title=b.terms["title"],
        start=b.terms["start"],
        end=b.terms["end"],
        demo=o.is_demo,
        parcels=[]
        if o.scenario
        else [dict(id=x.id, quantity=x.quantity, collected=bool(x.collected_at)) for x in parcels(db, t)],
        simulation_code=t.code if o.scenario and o.is_demo and enabled() else None,
        expires=t.expires,
        earnings_paise=3000 if t.status == "DELIVERED" else 0,
    )


@router.post("/plan/{bid}", dependencies=csrf)
def plan(bid: int, rider_user_id: int, user=admin, db=Depends(get_db)):
    o = locked(db, bid)
    b = db.get(Batch, bid)
    r = profile(db, rider_user_id)
    check(
        b
        and b.status == "READY_FOR_PICKUP"
        and kitchen(db, bid).status == "READY_FOR_PICKUP"
        and o.status == "LOCKED"
        and o.is_demo == r.is_demo
        and r.user.is_active,
        "Check readiness and rider.",
    )
    check(not db.scalar(select(Trip.id).filter_by(batch_id=bid)), "Already planned.")
    free(db, r)
    result = []
    pending = iter(db.scalars(select(Order).filter_by(batch_id=bid).order_by(Order.id)))
    remaining = 0
    capacity = r.maximum_meal_capacity
    for i, start in enumerate(range(0, b.quantity, capacity), 1):
        t = Trip(
            batch_id=bid,
            sequence=i,
            quantity=min(capacity, b.quantity - start),
            status="ASSIGNED" if i == 1 else "AVAILABLE",
            rider_id=r.id if i == 1 else None,
        )
        db.add(t)
        db.flush()
        space = t.quantity
        while space:
            if not remaining:
                order = next(pending)
                remaining = order.quantity
            n = min(space, remaining)
            db.add(Parcel(trip_id=t.id, order_id=order.id, quantity=n))
            remaining -= n
            space -= n
        result.append(t.quantity)
    emit(db, o, "delivery.assigned", users=[r.user_id], public=False)
    db.commit()
    return SuccessResponse(data=result)


@router.get("/trips")
def trips(user=rider, db=Depends(get_db)):
    r = profile(db, user.id)
    stmt = (
        select(Trip)
        .join(RestaurantOffer, RestaurantOffer.id == Trip.batch_id)
        .where(
            RestaurantOffer.is_demo == r.is_demo,
            (RestaurantOffer.scenario.is_(None) | ~RestaurantOffer.scenario.startswith("archive-")),
            (Trip.rider_id == r.id)
            | ((Trip.status == "AVAILABLE") & (Trip.quantity <= r.maximum_meal_capacity)),
        )
        .order_by(Trip.id)
    )
    return SuccessResponse(data=[describe(db, t) for t in db.scalars(stmt)])


@router.post("/availability", dependencies=csrf)
def availability(available: bool, user=rider, db=Depends(get_db)):
    r = profile(db, user.id)
    if not available:
        free(db, r)
    r.availability_status = "AVAILABLE" if available else "OFFLINE"
    db.commit()
    return SuccessResponse(data=r.availability_status)


class Move(BaseModel):
    status: Literal[
        "REJECT",
        "ACCEPTED",
        "ARRIVED_AT_RESTAURANT",
        "PICKED_UP",
        "OUT_FOR_DELIVERY",
        "ARRIVED_AT_CAMPUS",
        "DELIVERED",
        "REISSUE",
    ]
    quantity: int | None = None
    parcel_id: int | None = None
    code: str = ""


@router.post("/trips/{tid}", dependencies=csrf)
def move(tid: int, p: Move, user=rider, db=Depends(get_db)):
    bid = db.scalar(select(Trip.batch_id).filter_by(id=tid))
    if not bid:
        raise NotFoundError()
    o = locked(db, bid)
    r = profile(db, user.id)
    t = db.get(Trip, tid, populate_existing=True)
    b = db.get(Batch, bid)
    if o.is_demo != r.is_demo or (t.rider_id != r.id and t.status != "AVAILABLE"):
        raise AuthorizationError()
    check(
        o.status == "LOCKED"
        and b.status in {"READY_FOR_PICKUP", "OUT_FOR_DELIVERY"}
        and t.quantity <= r.maximum_meal_capacity,
        "Trip unavailable.",
    )
    if t.status == "AVAILABLE":
        free(db, r)
        check(p.status == "ACCEPTED", "Accept this assignment first.")
        t.status = "ASSIGNED"
        t.rider_id = r.id
    event = "delivery.updated"
    if p.status == "REJECT":
        check(t.status in {"ASSIGNED", "ACCEPTED", "ARRIVED_AT_RESTAURANT"}, "Already collected.")
        t.rider_id = None
        t.status = "AVAILABLE"
    elif p.status == "REISSUE":
        check(t.status == "ARRIVED_AT_CAMPUS" and utcnow() >= t.expires, "Wait for the code to expire.")
        issue_all(db, o, t)
    else:
        check(t.status in flow[:-1] and flow[flow.index(t.status) + 1] == p.status, "Invalid delivery step.")
        if p.status == "PICKED_UP":
            k = kitchen(db, bid)
            check(
                k.status in {"READY_FOR_PICKUP", "HANDED_OVER"} and p.quantity == t.quantity,
                "Verify package count with the kitchen.",
            )
            if not db.scalar(
                select(Trip.id).where(
                    Trip.batch_id == bid, Trip.id != tid, Trip.status.in_(["AVAILABLE", *flow[:3]])
                )
            ):
                k.status = "HANDED_OVER"
        if p.status == "OUT_FOR_DELIVERY":
            if b.status == "READY_FOR_PICKUP":
                advance(db, o, b, "OUT_FOR_DELIVERY", "delivery.started")
        if p.status == "ARRIVED_AT_CAMPUS":
            issue_all(db, o, t)
        if p.status == "DELIVERED":
            pieces = parcels(db, t)
            target = (
                t
                if o.scenario
                else next((x for x in pieces if x.id == p.parcel_id and not x.collected_at), None)
            )
            check(
                target and target.code and target.attempts < 3 and utcnow() < target.expires,
                "Code locked or expired. Request another after expiry.",
            )
            if not p.code.isascii() or not compare_digest(target.code, p.code):
                target.attempts += 1
                db.commit()
                check(False, "Incorrect handover code.")
            target.code = None
            for x in pieces:
                if o.scenario or x is target:
                    x.collected_at = utcnow()
                    emit(
                        db,
                        o,
                        "collection.confirmed",
                        users=[db.get(Order, x.order_id).student_id],
                        public=False,
                    )
            if any(not x.collected_at for x in pieces):
                db.commit()
                return SuccessResponse(data=describe(db, t))
            if not db.scalar(
                select(Trip.id).where(Trip.batch_id == bid, Trip.id != tid, Trip.status != "DELIVERED")
            ):
                advance(db, o, b, "DELIVERED", "delivery.completed")
        t.status = p.status
    emit(db, o, event, users=[user.id], public=False)
    db.commit()
    return SuccessResponse(data=describe(db, t))


def parcels(db, t):
    return list(db.scalars(select(Parcel).filter_by(trip_id=t.id).order_by(Parcel.id)))


def issue_all(db, o, t):
    issue(t)
    if not o.scenario:
        t.code = None
        used = set()
        for x in parcels(db, t):
            if x.collected_at:
                continue
            issue(x)
            while x.code in used:
                issue(x)
            used.add(x.code)
            x.expires = t.expires
            emit(db, o, "collection.ready", users=[db.get(Order, x.order_id).student_id], public=False)


def issue(t):
    t.code = f"{randbelow(1000000):06d}"
    t.expires = utcnow() + timedelta(minutes=5)
    t.attempts = 0
