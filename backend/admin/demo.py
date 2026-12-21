"""Isolated synthetic scenarios. No mutation by arbitrary offer or user id."""

from datetime import timedelta
from typing import Literal
from uuid import uuid4
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select, text
from backend.admin.models import AuditLog
from backend.authentication.models import User, Role
from backend.core.config import get_settings
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.exceptions import AuthorizationError
from backend.core.models import CollectionPoint, Campus
from backend.core.schemas import SuccessResponse
from fastapi.encoders import jsonable_encoder


from backend.restaurants.models import RestaurantProfile
from backend.offers.models import RestaurantOffer, PriceTier, OfferItem, KitchenBatch, utcnow
from backend.orders.models import Batch, Quote, Trip
from backend.orders.service import close, orders
from backend.payments.service import transact, payment
from backend.commitments.models import Commitment
from backend.pricing.service import check, snapshot, locked, active
from backend.notifications.events import emit


def response(data):
    return SuccessResponse(data=jsonable_encoder(data))


router = APIRouter(prefix="/admin/demo", tags=["Development"])


class Command(BaseModel):
    scenario: Literal["stage", "practice"] = "stage"
    action: Literal["open", "reset", "regular", "six", "one", "add", "withdraw", "advance", "capture"] = (
        "open"
    )
    quantity: int = Field(default=1, ge=1, le=60)
    cap: int = Field(default=8400, ge=1, le=10000000)
    commitment_id: int | None = None


def enabled():
    s = get_settings()
    return s.APP_ENV in ("development", "test") and s.DEMO_ACCOUNTS_ENABLED


def seed(db, name):
    cp = db.scalar(
        select(CollectionPoint)
        .join(Campus)
        .where(
            Campus.name == "MIT Academy of Engineering",
            CollectionPoint.name == "Hostel Gate",
            CollectionPoint.is_demo,
        )
    )
    r = db.scalar(
        select(RestaurantProfile)
        .join(User)
        .where(User.email == "restaurant@example.test", RestaurantProfile.is_demo)
    )
    check(cp and r, "Run the development seed first.")
    end = utcnow() + timedelta(days=1)
    o = RestaurantOffer(
        scenario=name,
        restaurant_profile_id=r.id,
        campus_id=cp.campus_id,
        title="Maharaja Veg Thali",
        reference_price_paise=12900,
        maximum_capacity=60,
        minimum_quantity=10,
        closes_at=end,
        collection_point_id=cp.id,
        delivery_start=end + timedelta(hours=1),
        delivery_end=end + timedelta(hours=2),
        is_demo=True,
        items=[
            OfferItem(item_name=n, quantity_per_meal=q, unit=u)
            for n, q, u in [
                ("Roti", 3, "pcs"),
                ("Paneer", 1, "portion"),
                ("Dal", 1, "portion"),
                ("Rice", 1, "portion"),
            ]
        ],
        tiers=[
            PriceTier(minimum_quantity=i * 10, unit_price_paise=p)
            for i, p in enumerate([10900, 9900, 8900, 8400, 7900], 1)
        ],
    )
    db.add(o)
    db.flush()
    db.add(KitchenBatch(offer_id=o.id, restaurant_profile_id=r.id))
    db.flush()
    emit(db, o, "offer.created")
    return o


def add(db, o, count, cap, qty):
    role = db.scalar(select(Role.id).filter_by(name="STUDENT"))
    check(cap >= o.tiers[-1].unit_price_paise, "Budget below every tier.")
    check(len(active(db, o.id)) + count <= 120, "Scenario full.")
    for _ in range(count):
        uid = uuid4().hex
        user = User(
            full_name="Synthetic participant",
            email=uid + "@simulation.invalid",
            password_hash="!",
            role_id=role,
            is_active=False,
            is_demo=True,
        )
        db.add(user)
        db.flush()
        db.add(
            Commitment(
                offer_id=o.id,
                student_id=user.id,
                offer_version=o.version,
                quantity=qty,
                max_unit_price_paise=cap,
                allow_conditional=True,
                request_key=uid,
                original=uid,
                expires_at=o.closes_at,
            )
        )
    emit(db, o, "commitment.created", {"count": count})


def execute(db, p, actor=None):
    if not enabled():
        raise AuthorizationError()
    db.execute(text("SELECT pg_advisory_xact_lock(728191)"))
    oid = db.scalar(select(RestaurantOffer.id).filter_by(scenario=p.scenario, is_demo=True))
    o = locked(db, oid) if oid else None
    if o and p.action == "reset":
        o.scenario = "archive-" + uuid4().hex
        o.status = "CANCELLED"
        emit(db, o, "demo.archived", public=False)
        for c in active(db, o.id):
            c.status = "CANCELLED"
        for t in db.scalars(select(Trip).filter_by(batch_id=o.id).where(Trip.status != "DELIVERED")):
            t.status = "CANCELLED"
            t.code = None
        db.flush()
        o = None
    if not o:
        o = seed(db, p.scenario)
    if p.action == "advance":
        close(db, o.id, demo_clock=True)
    elif p.action == "capture":
        check(db.get(Batch, o.id), "Close this scenario first.")
        for row in orders(db, o.id):
            if payment(db, row).status in {"AUTHORIZED", "FAILED"}:
                transact(db, o, row, "capture", "demo-capture")
    elif p.action not in {"open", "reset"}:
        check(o.status == "OPEN" and utcnow() < o.closes_at, "Reset this closed demonstration.")
        if p.action == "withdraw":
            c = next((r for r in active(db, o.id) if r.id == p.commitment_id), None)
            check(c, "Choose an active synthetic commitment.")
            c.status = "WITHDRAWN"
            c.withdrawn_at = utcnow()
            emit(db, o, "commitment.withdrawn")
        elif p.action == "regular":
            check(not active(db, o.id), "Start with an empty scenario.")
            add(db, o, 43, 8400, 1)
        elif p.action == "add":
            add(db, o, 1, p.cap, p.quantity)
        else:
            add(db, o, 6 if p.action == "six" else 1, 8000, 1)
    q = snapshot(db, o)
    if p.action != "open":
        db.add(
            AuditLog(actor_user_id=actor, action="demo." + p.action, entity_type="offer", entity_id=str(o.id))
        )
    return dict(
        quote=q,
        reference=o.reference_price_paise,
        title=o.title,
        batch=db.get(Batch, o.id),
        tiers=[[t.minimum_quantity, t.unit_price_paise] for t in o.tiers],
        participants=[
            dict(id=c.id, status=c.status, quantity=c.quantity)
            for c in db.scalars(select(Commitment).filter_by(offer_id=o.id).order_by(Commitment.id))
        ],
        history=[
            r.snapshot for r in db.scalars(select(Quote).filter_by(offer_id=o.id).order_by(Quote.version))
        ],
    )


@router.post("", dependencies=[Depends(verify_csrf)])
def demo(p: Command, user=Depends(require_roles(RoleName.ADMIN)), db=Depends(get_db)):
    result = execute(db, p, user.id)
    db.commit()
    return response(data=result)
