"""Only sanitized invalidations and public price snapshots enter the outbox."""

from sqlalchemy import event, text
from sqlalchemy.orm import Session
from backend.orders.models import Event


def emit(db, offer, name, data=None, users=(), public=True):
    rooms = {"admin", f"user-{offer.restaurant_profile.user_id}"}
    if public:
        rooms.add(f"offer-{offer.id}")
    rooms.update(f"user-{uid}" for uid in users)
    db.info.setdefault("outbox", []).extend(
        Event(room=r, name=name, offer_id=offer.id, data=data or {}) for r in sorted(rooms)
    )


@event.listens_for(Session, "before_commit")
def publish(db):
    pending = db.info.pop("outbox", [])
    if pending:
        db.flush()
        # Serialize only event inserts so committed cursors cannot skip slower transactions.
        db.execute(text("SELECT pg_advisory_xact_lock(728190)"))
        db.add_all(pending)


@event.listens_for(Session, "after_rollback")
def discard(db):
    db.info.pop("outbox", None)
