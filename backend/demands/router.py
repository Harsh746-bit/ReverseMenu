from datetime import timedelta, timezone
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import AwareDatetime, BaseModel, Field
from sqlalchemy import func, select, text

from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.models import Campus, CollectionPoint
from backend.core.schemas import SuccessResponse
from backend.offers.models import RestaurantOffer as Offer
from backend.offers.models import utcnow
from backend.offers.schemas import OfferItemInput
from backend.offers.service import _to_offer_out
from backend.orders.models import Event, Quote
from backend.pricing.service import check, valid
from backend.recommendations.match import parse, safe, score
from backend.restaurants.schemas import AnonymizedDemandCluster
from backend.students.models import StudentProfile

from .models import Bookmark, Demand, Seat

router = APIRouter(prefix="/demands", tags=["Campus"])
student = Depends(require_roles(RoleName.STUDENT))
csrf = [Depends(verify_csrf)]


class Terms(BaseModel):
    quantity: int = Field(gt=0, le=50)
    cap: int = Field(gt=0, le=10000000)


class Request(Terms):
    title: str = Field(min_length=2, max_length=100)
    components: list[OfferItemInput] = Field(min_length=1, max_length=12)
    start: AwareDatetime
    end: AwareDatetime
    separate: bool = False


def profile(db, user):
    p = db.scalar(select(StudentProfile).filter_by(user_id=user.id))
    check(p and p.preferred_collection_point_id, "Choose your campus pickup point.")
    return p


def compatible(p, d):
    return (
        d.campus_id == p.campus_id
        and d.point_id == p.preferred_collection_point_id
        and d.diet == p.dietary_preference
        and safe(p, d.title, [i["item_name"] for i in d.components])
    )


def open_rows(db, campus=None):
    stmt = (
        select(Demand, func.count(Seat.user_id), func.sum(Seat.quantity), func.avg(Seat.cap))
        .join(Seat)
        .join(Campus, Campus.id == Demand.campus_id)
        .join(CollectionPoint, CollectionPoint.id == Demand.point_id)
        .where(Demand.closes_at > utcnow(), Campus.is_active, CollectionPoint.is_active)
        .group_by(Demand.id)
        .order_by(Demand.id.desc())
    )
    if campus:
        stmt = stmt.where(Demand.campus_id == campus)
    return db.execute(stmt).all()


def inbox(db, tag=None, demo=None):
    rows = []
    for d, count, qty, _ in open_rows(db):
        campus = db.get(Campus, d.campus_id)
        if (tag and d.diet.casefold() != tag.casefold()) or (demo is not None and campus.is_demo != demo):
            continue
        local = d.start.astimezone(timezone(timedelta(hours=5, minutes=30)))
        slot = local.strftime("%d %b %H:%M") + "–" + d.end.astimezone(local.tzinfo).strftime("%H:%M IST")
        rows.append(
            AnonymizedDemandCluster(
                demand_cluster_id=d.id,
                campus_name=campus.name,
                collection_point_name=db.get(CollectionPoint, d.point_id).name,
                meal_title=d.title,
                dietary_tag=d.diet,
                meal_window="Breakfast" if local.hour < 11 else "Lunch" if local.hour < 16 else "Dinner",
                participant_count=count,
                requested_quantity=qty,
                target_window=slot,
                delivery_slot_label=slot,
                suggested_budget_band_paise="Private",
                required_items=[
                    f"{i['quantity_per_meal']} {i['unit']} {i['item_name']}" for i in d.components
                ],
                components=d.components,
                delivery_start=d.start.isoformat(),
                delivery_end=d.end.isoformat(),
                closes_at=d.closes_at.isoformat(),
                is_demo=False,
            )
        )
    return rows


class Phrase(BaseModel):
    text: str = Field(min_length=1, max_length=400)


@router.post("/parse", dependencies=csrf)
def extract(p: Phrase, user=student):
    return SuccessResponse(data=parse(p.text))


@router.post("", dependencies=csrf)
def create(p: Request, user=student, db=Depends(get_db)):
    student_profile = profile(db, user)
    d = Demand(
        campus_id=student_profile.campus_id,
        point_id=student_profile.preferred_collection_point_id,
        diet=student_profile.dietary_preference,
        title=p.title.strip(),
        components=[i.model_dump() for i in p.components],
        start=p.start,
        end=p.end,
        closes_at=p.start - timedelta(minutes=5),
    )
    check(
        compatible(student_profile, d)
        and d.title
        and all(i.item_name.strip() and i.unit.strip() for i in p.components),
        "Check meal details and dietary restrictions.",
    )
    check(
        utcnow() < d.closes_at and timedelta(minutes=5) <= d.end - d.start <= timedelta(hours=4),
        "Allow preparation time and a 5–240 minute window.",
    )
    db.execute(text("SELECT pg_advisory_xact_lock(39174,:point)"), dict(point=d.point_id))
    matches = sorted(
        [
            (score(d, r, p.cap, float(cap)), r.id)
            for r, _, _, cap in open_rows(db, d.campus_id)
            if compatible(student_profile, r)
        ],
        reverse=True,
    )
    ids = [i for v, i in matches if v >= 0.7]
    if ids and not p.separate:
        return SuccessResponse(data=dict(matches=ids))
    db.add(d)
    db.flush()
    db.add(Seat(demand_id=d.id, user_id=user.id, quantity=p.quantity, cap=p.cap))
    db.commit()
    return SuccessResponse(data=dict(id=d.id))


@router.post("/{did}/join", dependencies=csrf)
def join(did: int, p: Terms, user=student, db=Depends(get_db)):
    d = db.scalar(select(Demand).filter_by(id=did).with_for_update())
    check(
        d and compatible(profile(db, user), d) and d.closes_at > utcnow(),
        "Request unavailable for your diet or pickup point.",
    )
    check(
        db.scalar(select(Seat.user_id).filter_by(demand_id=did)) and not db.get(Seat, (did, user.id)),
        "Already joined or unavailable.",
    )
    db.add(Seat(demand_id=did, user_id=user.id, quantity=p.quantity, cap=p.cap))
    db.commit()
    return SuccessResponse(data=did)


@router.delete("/{did}", dependencies=csrf)
def leave(did: int, user=student, db=Depends(get_db)):
    d = db.scalar(select(Demand).filter_by(id=did).with_for_update())
    s = db.get(Seat, (did, user.id))
    check(s and d.closes_at > utcnow(), "Request unavailable.")
    db.delete(s)
    db.commit()
    return SuccessResponse(data=did)


@router.post("/save/{kind}/{target}", dependencies=csrf)
def save(kind: Literal["offer", "demand"], target: int, user=student, db=Depends(get_db)):
    row = db.get(Bookmark, (user.id, kind, target))
    if row:
        db.delete(row)
    else:
        obj = db.get(Demand if kind == "demand" else Offer, target)
        check(obj and obj.campus_id == profile(db, user).campus_id, "Unavailable.")
        db.add(Bookmark(user_id=user.id, kind=kind, target=target))
    db.commit()
    return SuccessResponse(data=target)


@router.get("")
def market(user=student, db=Depends(get_db)):
    p = profile(db, user)
    rooms = []
    for d, count, qty, avg in open_rows(db, p.campus_id):
        if not compatible(p, d):
            continue
        s = db.get(Seat, (d.id, user.id))
        age = (utcnow() - d.created_at).total_seconds() / 3600
        rooms.append(
            dict(
                id=d.id,
                title=d.title,
                start=d.start,
                end=d.end,
                closes_at=d.closes_at,
                components=d.components,
                count=count,
                quantity=qty,
                mine=dict(quantity=s.quantity, cap=s.cap) if s else None,
                trend=round(count / (1 + age), 2),
            )
        )
    offers = []
    for o in db.scalars(
        select(Offer)
        .filter_by(
            campus_id=p.campus_id,
            collection_point_id=p.preferred_collection_point_id,
            status="OPEN",
            scenario=None,
            is_demo=user.is_demo,
            dietary_tag=p.dietary_preference,
        )
        .where(Offer.closes_at > utcnow())
    ).unique():
        if not valid(db, o) or not safe(p, o.title, [i.item_name for i in o.items]):
            continue
        q = db.scalar(select(Quote).filter_by(offer_id=o.id).order_by(Quote.version.desc()).limit(1))
        info = _to_offer_out(o).model_dump()
        seat = db.get(Seat, (o.demand_cluster_id, user.id)) if o.demand_cluster_id else None
        budget = seat.cap if seat else p.preferred_meal_budget_paise
        offers.append(
            dict(
                **info,
                pricing=q.snapshot
                if q
                else dict(eligible_meals=0, waiting_meals=0, next_threshold=o.minimum_quantity),
                fits=o.tiers[-1].unit_price_paise <= budget,
                requested=bool(seat),
            )
        )
    offers.sort(key=lambda x: (x["fits"], x["requested"], x["ranking_score"]), reverse=True)
    events = [
        dict(name=e.name, offer=e.offer_id, time=e.created_at)
        for e in db.scalars(
            select(Event).filter_by(room=f"user-{user.id}").order_by(Event.id.desc()).limit(40)
        )
    ]
    saved = [f"{r.kind}-{r.target}" for r in db.scalars(select(Bookmark).filter_by(user_id=user.id))]
    return SuccessResponse(
        data=dict(
            rooms=sorted(rooms, key=lambda r: r["trend"], reverse=True),
            offers=offers,
            saved=saved,
            events=events,
        )
    )
