"""Explicit projections. Never serialize accounts, commitments or OTP records wholesale."""

from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from backend.admin.demo import enabled
from backend.admin.models import AuditLog
from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles, verify_csrf
from backend.core.models import Campus, CollectionPoint
from backend.core.schemas import SuccessResponse
from backend.core.config import get_settings
from backend.deliveries.models import DeliveryPartnerProfile as Rider
from backend.restaurants.models import RestaurantProfile as Restaurant
from backend.restaurants.service import list_anonymized_campus_demands
from backend.offers.models import RestaurantOffer as Offer, KitchenBatch, utcnow
from backend.orders.models import Quote, Order, Batch, Payment, Settlement, Trip, Event, Refund, Ledger
from backend.commitments.models import Commitment
from backend.pricing.service import check, locked, snapshot
from backend.forecasting.report import benchmark
from backend.integrations.mcp.adapter import get_mcp_adapter

router = APIRouter(prefix="/admin", tags=["Operations"])
admin = Depends(require_roles(RoleName.ADMIN))


@router.post("/restaurants/{rid}", dependencies=[Depends(verify_csrf)])
def approve(rid: int, approved: bool, user=admin, db=Depends(get_db)):
    r = db.get(Restaurant, rid)
    check(enabled() and r and r.is_demo, "Only demonstration restaurants can be managed.")
    r.verification_status = "VERIFIED" if approved else "REJECTED"
    r.is_available = approved
    db.flush()
    for oid in db.scalars(select(Offer.id).filter_by(restaurant_profile_id=rid, status="OPEN")).all():
        snapshot(db, locked(db, oid))
    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="restaurant.approve" if approved else "restaurant.suspend",
            entity_type="restaurant",
            entity_id=str(rid),
        )
    )
    db.commit()
    return SuccessResponse(data=r.verification_status)


@router.get("/operations")
def operations(user=admin, db=Depends(get_db)):
    def rows(model):
        return db.scalars(select(model).order_by(model.id.desc())).unique().all()

    def project(model, fields, where=lambda r: True):
        return [{k: getattr(r, k) for k in fields.split()} for r in rows(model) if where(r)]

    offers = {o.id: o for o in rows(Offer) if not (o.scenario or "").startswith("archive-")}
    restaurants = rows(Restaurant)
    campuses = rows(Campus)
    batches = {b.id: b for b in rows(Batch) if b.id in offers}
    orders = {r.id: r for r in rows(Order) if r.batch_id in batches}
    payments = [p for p in rows(Payment) if p.order_id in orders]
    trips = [t for t in rows(Trip) if t.batch_id in batches]
    settlements = [s for s in rows(Settlement) if s.batch_id in batches]
    students = [
        u for u in rows(User) if u.role.name == "STUDENT" and not u.email.endswith("@simulation.invalid")
    ]
    demands = list_anonymized_campus_demands() if enabled() else []
    from backend.demands.router import inbox

    live_requests = inbox(db)
    current = [
        o
        for o in offers.values()
        if o.status == "OPEN"
        and o.closes_at > utcnow()
        and o.restaurant_profile.is_available
        and o.restaurant_profile.verification_status == "VERIFIED"
    ]
    confirmed = [
        b
        for b in batches.values()
        if b.status
        in ("PAYMENT_CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "OUT_FOR_DELIVERY", "DELIVERED", "SETTLED")
    ]

    def performance(pool):
        ids = {o.id for o in pool}
        return dict(
            offers=len(ids),
            confirmed=sum(b.quantity for b in confirmed if b.id in ids),
            gross_paise=sum(b.price * b.quantity for b in confirmed if b.id in ids),
        )

    active_ids = [o.id for o in current]
    metrics = {
        "Registered students": len(students),
        "Restaurants": len(restaurants),
        "Riders": len(rows(Rider)),
        "Campuses": len(campuses),
        "Active partners": sum(r.is_available and r.verification_status == "VERIFIED" for r in restaurants),
        "Live demands": len(live_requests),
        "Demo demands": len(demands),
        "Active offers": len(current),
        "Eligible commitments": db.scalar(
            select(func.count(Commitment.id)).where(
                Commitment.status == "ELIGIBLE",
                Commitment.offer_id.in_(active_ids),
                Commitment.expires_at > utcnow(),
            )
        ),
        "Confirmed meals": sum(b.quantity for b in confirmed),
        "Gross order value": sum(b.quantity * b.price for b in confirmed),
        "Student savings": sum((b.terms["reference"] - b.price) * b.quantity for b in confirmed),
        "Restaurant payouts": sum(s.payout for s in settlements),
        "Active trips": sum(t.status not in ("DELIVERED", "CANCELLED", "AVAILABLE") for t in trips),
        "Failed payments": sum(p.status == "FAILED" for p in payments),
        "Refunds": sum(p.refunded for p in payments),
    }
    quotes = {}
    latest_quotes = select(Quote).distinct(Quote.offer_id).order_by(Quote.offer_id, Quote.version.desc())
    for q in db.scalars(latest_quotes):
        if q.offer_id in offers:
            quotes.setdefault(q.offer_id, dict(q.snapshot, version=q.version))
    for o in current:
        quotes.setdefault(
            o.id,
            dict(
                offer_id=o.id,
                status="OPEN",
                current_unit_price_paise=None,
                eligible_meals=0,
                waiting_meals=0,
                maximum_capacity=o.maximum_capacity,
                next_threshold=o.tiers[0].minimum_quantity,
                next_unit_price_paise=o.tiers[0].unit_price_paise,
                additional_eligible_meals_needed=o.tiers[0].minimum_quantity,
                version=0,
            ),
        )
    report = benchmark()
    mcp = get_mcp_adapter().get_status()
    cfg = get_settings()
    events = [
        dict(id=e.id, event=e.name, offer=e.offer_id, time=e.created_at)
        for e in db.scalars(select(Event).filter_by(room="admin").order_by(Event.id.desc()).limit(100))
    ]
    tables = {
        "Live marketplace": events,
        "Campus activity": [
            dict(campus=c.name, **performance([o for o in offers.values() if o.campus_id == c.id]))
            for c in campuses
        ],
        "Students": [dict(id=u.id, name=u.full_name, active=u.is_active, demo=u.is_demo) for u in students],
        "Restaurants": project(
            Restaurant, "id restaurant_name verification_status is_available maximum_capacity is_demo"
        ),
        "Delivery partners": project(
            Rider,
            "user_id vehicle_type maximum_meal_capacity availability_status verification_status is_demo",
        ),
        "Campuses": project(Campus, "id name city is_active is_demo"),
        "Collection points": project(CollectionPoint, "id name campus_id is_active is_demo"),
        "Demand monitoring": [
            dict(
                source="Demo" if d.is_demo else "Students",
                meal=d.meal_title,
                campus=d.campus_name,
                quantity=d.requested_quantity,
                period=d.meal_window,
            )
            for d in live_requests + demands
        ],
        "Active offers": [
            dict(id=o.id, meal=o.title, closes=o.closes_at, capacity=o.maximum_capacity, demo=o.is_demo)
            for o in current
        ],
        "Pricing monitor": list(quotes.values()),
        "Order batches": [
            dict(
                id=b.id,
                meal=b.terms["title"],
                status=b.status,
                quantity=b.quantity,
                price_paise=b.price,
                demo=offers[b.id].is_demo,
            )
            for b in batches.values()
        ],
        "Kitchen status": project(
            KitchenBatch, "offer_id status locked_quantity updated_at", lambda k: k.offer_id in offers
        ),
        "Delivery management": project(
            Trip, "id batch_id sequence rider_id quantity status", lambda t: t.batch_id in batches
        ),
        "Transactions": [
            dict(
                order=p.order_id,
                batch=orders[p.order_id].batch_id,
                status=p.status,
                amount_paise=p.amount,
                refunded_paise=p.refunded,
            )
            for p in payments
        ],
        "Refunds": [
            dict(id=f.id, amount_paise=f.amount, time=f.created_at)
            for f in db.scalars(
                select(Refund).join(Ledger).where(Ledger.payment_id.in_([p.id for p in payments]))
            )
        ],
        "Settlements": [
            dict(
                batch=s.batch_id,
                gross_paise=s.gross,
                payout_paise=s.payout,
                contribution_paise=s.contribution,
                savings_paise=s.savings,
            )
            for s in settlements
        ],
        "Financial analytics": [
            dict(
                captured_paise=sum(
                    p.amount for p in payments if p.status in ("CAPTURED", "REFUNDED", "PARTIAL_REFUND")
                ),
                refunds_paise=metrics["Refunds"],
                payouts_paise=metrics["Restaurant payouts"],
            )
        ],
        "Demand forecasting": report["week"],
        "Restaurant performance": [
            dict(
                name=r.restaurant_name,
                **performance([o for o in offers.values() if o.restaurant_profile_id == r.id]),
            )
            for r in restaurants
        ],
        "MCP health": [dict(mode=mcp.mode, status=mcp.status, note=mcp.note)],
        "Audit logs": project(AuditLog, "id actor_user_id action entity_type entity_id created_at"),
        "Notifications": [
            e
            for e in events
            if e["event"]
            in (
                "payment.failed",
                "delivery.completed",
                "batch.cancelled",
                "preparation.completed",
                "batch.locked",
            )
        ],
        "Settings": [
            dict(
                environment=cfg.APP_ENV,
                fee_paise=cfg.SIM_FEE,
                delivery_paise=cfg.SIM_DELIVERY,
                tax_paise=cfg.SIM_TAX,
                cost_paise=cfg.SIM_VARIABLE_COST,
            )
        ],
    }
    return SuccessResponse(
        data=dict(
            metrics=metrics,
            tables=tables,
            demo=enabled(),
            synthetic=any(o.is_demo for o in offers.values()) or bool(demands),
        )
    )
