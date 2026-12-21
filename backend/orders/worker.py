"""Restart-safe deadline sweep. Run continuously or use --once."""

import logging, sys, time
from sqlalchemy import select
from backend.core.database import session_scope
from backend.main import app  # register all mapped entities
from backend.orders.service import close
from backend.offers.models import RestaurantOffer as Offer, utcnow
from backend.pricing.service import snapshot, locked
from backend.commitments.models import Commitment, ACTIVE


def sweep():
    with session_scope() as db:
        expiring = select(Commitment.offer_id).where(
            Commitment.status.in_(ACTIVE), Commitment.expires_at <= utcnow()
        )
        ids = db.scalars(
            select(Offer.id)
            .where(
                Offer.scenario.is_(None),
                Offer.status == "OPEN",
                Offer.delivery_start.is_not(None),
                (Offer.closes_at <= utcnow()) | Offer.id.in_(expiring),
            )
            .order_by(Offer.closes_at, Offer.id)
        ).all()
    for oid in ids:
        try:
            with session_scope() as db:
                o = locked(db, oid)
                if o.closes_at <= utcnow():
                    close(db, oid)
                else:
                    snapshot(db, o)
        except Exception:
            logging.exception("Could not close offer %s", oid)


if __name__ == "__main__":
    while True:
        sweep()
        if "--once" in sys.argv:
            break
        time.sleep(10)
