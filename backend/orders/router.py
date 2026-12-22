from typing import Literal
from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field
from sqlalchemy import select
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.constants import RoleName as R
from backend.core.exceptions import NotFoundError
from backend.core.schemas import SuccessResponse
from fastapi.encoders import jsonable_encoder


from backend.demands.models import Parcel
from backend.orders.models import Batch, Order, Trip, History
from backend.orders.service import close, kitchen
from backend.offers.models import RestaurantOffer
from backend.payments.service import payment, transact, settle
from backend.pricing.service import locked


def response(data):
    return SuccessResponse(data=jsonable_encoder(data))


router = APIRouter(tags=["Orders and simulation"])
admin = Depends(require_roles(R.ADMIN))
student = Depends(require_roles(R.STUDENT))
csrf = [Depends(verify_csrf)]


def public_terms(b):
    return {k: v for k, v in b.terms.items() if k != "simulation_policy"}


def detail(db, row):
    b = db.get(Batch, row.batch_id)
    p = payment(db, row)
    k = kitchen(db, b.id)
    return dict(
        created_at=row.created_at,
        id=row.id,
        batch_id=b.id,
        quantity=row.quantity,
        amount_paise=row.amount,
        status=row.status,
        simulation=True,
        payment=p.status,
        refunded_paise=p.refunded,
        terms=public_terms(b),
        kitchen=k.status,
        history=list(db.scalars(select(History.status).filter_by(order_id=row.id).order_by(History.id))),
        trips=[
            dict(
                parcel_id=x.id,
                quantity=x.quantity,
                collected=x.collected_at,
                expires=x.expires,
                status=t.status,
                simulation_code=x.code if t.status == "ARRIVED_AT_CAMPUS" else None,
            )
            for t, x in db.execute(
                select(Trip, Parcel).join(Parcel).where(Parcel.order_id == row.id).order_by(Trip.sequence)
            )
        ],
    )


def owned(db, user, oid):
    row = db.get(Order, oid)
    if not row or (user.role.name != R.ADMIN and row.student_id != user.id):
        raise NotFoundError()
    return row


@router.get("/orders")
def history(user=student, db=Depends(get_db)):
    return SuccessResponse(
        data=[
            detail(db, r)
            for r in db.scalars(select(Order).filter_by(student_id=user.id).order_by(Order.id.desc()))
        ]
    )


@router.get("/orders/{oid}")
def order(oid: int, user=student, db=Depends(get_db)):
    return response(data=detail(db, owned(db, user, oid)))


@router.get("/batches/{bid}")
def batch(bid: int, user=Depends(require_roles(R.ADMIN, R.RESTAURANT, R.STUDENT)), db=Depends(get_db)):
    o = db.get(RestaurantOffer, bid)
    if not o or (
        user.role.name != R.ADMIN
        and o.restaurant_profile.user_id != user.id
        and not db.scalar(select(Order.id).filter_by(student_id=user.id, batch_id=bid))
    ):
        raise NotFoundError()
    b = db.get(Batch, bid)
    if not b:
        return response(data=dict(id=bid, status=o.status))
    return response(data={**jsonable_encoder(b), "terms": public_terms(b)})


@router.post("/batches/{bid}/lock", dependencies=csrf)
def lock(bid: int, user=admin, db=Depends(get_db)):
    b = close(db, bid)
    db.commit()
    return response(data=b)


class Simulation(BaseModel):
    action: Literal["capture", "fail", "refund", "release"]
    key: str = Field(min_length=1, max_length=100)
    amount_paise: int | None = Field(default=None, gt=0, strict=True)


@router.post("/orders/{oid}/simulate", dependencies=csrf)
def simulate(oid: int, p: Simulation, user=Depends(require_roles(R.ADMIN, R.STUDENT)), db=Depends(get_db)):
    row = owned(db, user, oid)
    if user.role.name != R.ADMIN and p.action in {"refund", "release"}:
        raise NotFoundError()
    o = locked(db, row.batch_id)
    db.refresh(row)
    entry = transact(db, o, row, p.action, p.key, p.amount_paise)
    db.commit()
    return response(data=entry)


@router.post("/batches/{bid}/settle", dependencies=csrf)
def settlement(bid: int, user=admin, db=Depends(get_db)):
    result = settle(db, locked(db, bid))
    db.commit()
    return response(data=result)
