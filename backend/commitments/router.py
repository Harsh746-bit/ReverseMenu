from hashlib import sha256
from fastapi import APIRouter, Depends, Header
from pydantic import BaseModel, ConfigDict, Field, AwareDatetime
from sqlalchemy import select
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.exceptions import NotFoundError
from backend.core.schemas import SuccessResponse
from backend.students.models import StudentProfile
from backend.commitments.models import Commitment, ACTIVE
from backend.pricing.service import locked, check, snapshot, valid
from backend.notifications.events import emit
from backend.offers.models import utcnow

router = APIRouter(prefix="/commitments", tags=["Commitments"])
student = Depends(require_roles(RoleName.STUDENT))
csrf = [Depends(verify_csrf)]


class Terms(BaseModel):
    model_config = ConfigDict(extra="forbid")
    quantity: int = Field(strict=True, gt=0, le=5000)
    max_unit_price_paise: int = Field(strict=True, gt=0, le=10000000)
    allow_conditional: bool = False
    expires_at: AwareDatetime | None = None
    required_items: list[str] = Field(default_factory=list, max_length=50)


class Join(Terms):
    offer_id: int
    offer_version: int


def view(c):
    return {
        k: getattr(c, k)
        for k in (
            "id",
            "offer_id",
            "offer_version",
            "quantity",
            "max_unit_price_paise",
            "allow_conditional",
            "status",
            "expires_at",
            "updated_at",
        )
    }


def apply(db, o, c, p, user):
    check(
        not o.scenario and user.is_demo == o.is_demo and valid(db, o) and utcnow() < o.closes_at,
        "Offer unavailable.",
    )
    profile = db.scalar(select(StudentProfile).where(StudentProfile.user_id == user.id))
    check(
        profile
        and profile.campus_id == o.campus_id
        and profile.dietary_preference.casefold() == o.dietary_tag.casefold(),
        "Campus or diet mismatch.",
    )
    from backend.recommendations.match import safe

    check(safe(profile, o.title, [i.item_name for i in o.items]), "Check dietary restrictions.")
    if o.demand_cluster_id and o.demand_cluster_id >= 1000000:
        from backend.demands.models import Seat

        seat = db.get(Seat, (o.demand_cluster_id, user.id))
        check(
            profile.preferred_collection_point_id == o.collection_point_id
            and (not seat or p.max_unit_price_paise <= seat.cap),
            "Check pickup point and your private maximum.",
        )
    check(
        {s.strip().casefold() for s in p.required_items} <= {i.item_name.casefold() for i in o.items},
        "Required items unavailable.",
    )
    check(
        p.quantity <= o.maximum_capacity and p.max_unit_price_paise >= o.tiers[-1].unit_price_paise,
        "Capacity or budget incompatible.",
    )
    c.quantity = p.quantity
    c.allow_conditional = p.allow_conditional
    c.max_unit_price_paise = p.max_unit_price_paise
    c.expires_at = p.expires_at or c.expires_at or o.closes_at
    check(utcnow() < c.expires_at <= o.closes_at, "Expiry must be in the future through closing.")
    db.add(c)
    q = snapshot(db, o)
    check(
        q["status"] == "OPEN" and p.quantity <= q["available_capacity"],
        "Insufficient scheduled kitchen capacity.",
    )
    check(
        p.allow_conditional
        or p.max_unit_price_paise >= (q["current_unit_price_paise"] or o.tiers[0].unit_price_paise),
        "Enable conditional participation to wait for a lower price.",
    )
    check(utcnow() < o.closes_at, "Deadline passed.")


@router.post("", dependencies=csrf)
def join(
    payload: Join,
    key: str = Header(alias="Idempotency-Key", min_length=1, max_length=100),
    user=student,
    db=Depends(get_db),
):
    o = locked(db, payload.offer_id)
    digest = sha256(payload.model_dump_json().encode()).hexdigest()
    snapshot(db, o)
    mine = select(Commitment).filter_by(student_id=user.id, offer_id=o.id)
    c = db.scalar(mine.filter_by(request_key=key))
    if c:
        check(c.original == digest, "Key already used for different terms.")
    else:
        check(o.version == payload.offer_version, "Refresh offer terms.")
        check(not db.scalar(mine.where(Commitment.status.in_(ACTIVE))), "Already participating.")
        c = Commitment(
            student_id=user.id, offer_id=o.id, offer_version=o.version, request_key=key, original=digest
        )
        apply(db, o, c, payload, user)
        emit(db, o, "commitment.created", users=[user.id])
    db.commit()
    return SuccessResponse(data=view(c))


@router.get("/me")
def mine(user=student, db=Depends(get_db)):
    stmt = select(Commitment).filter_by(student_id=user.id)
    for oid in db.scalars(
        stmt.with_only_columns(Commitment.offer_id)
        .where(Commitment.status.in_(ACTIVE))
        .order_by(Commitment.offer_id)
    ).all():
        snapshot(db, locked(db, oid))
        db.commit()
    return SuccessResponse(data=[view(c) for c in db.scalars(stmt.order_by(Commitment.id.desc()))])


def owned(db, user, cid):
    oid = db.scalar(select(Commitment.offer_id).filter_by(id=cid, student_id=user.id))
    if not oid:
        raise NotFoundError()
    o = locked(db, oid)
    snapshot(db, o)
    return o, db.get(Commitment, cid)


@router.patch("/{cid}", dependencies=csrf)
def change(cid: int, payload: Terms, user=student, db=Depends(get_db)):
    o, c = owned(db, user, cid)
    check(c.status in ACTIVE, "Commitment closed.")
    apply(db, o, c, payload, user)
    db.commit()
    return SuccessResponse(data=view(c))


@router.delete("/{cid}", dependencies=csrf)
def withdraw(cid: int, user=student, db=Depends(get_db)):
    o, c = owned(db, user, cid)
    if c.status != "WITHDRAWN":
        check(c.status in ACTIVE and utcnow() < o.closes_at, "Commitment closed.")
        c.status = "WITHDRAWN"
        c.withdrawn_at = utcnow()
        snapshot(db, o)
        emit(db, o, "commitment.withdrawn", users=[user.id])
    db.commit()
    return SuccessResponse(data=view(c))
