from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Boolean,
    CheckConstraint,
    ForeignKey,
    Index,
    UniqueConstraint,
    text,
)
from backend.core.database import Base
from backend.offers.models import utcnow

ACTIVE = ("PENDING_THRESHOLD", "ELIGIBLE", "WAITLISTED")


class Commitment(Base):
    __tablename__ = "commitments"
    __table_args__ = (
        CheckConstraint("quantity BETWEEN 1 AND 5000 AND max_unit_price_paise > 0"),
        Index(
            "one_live",
            "student_id",
            "offer_id",
            unique=True,
            postgresql_where=text("status IN ('PENDING_THRESHOLD','ELIGIBLE','WAITLISTED','LOCKED')"),
        ),
        UniqueConstraint("student_id", "offer_id", "request_key"),
    )
    id = Column(Integer, primary_key=True)
    student_id = Column(ForeignKey("users.id"), nullable=False, index=True)
    offer_id = Column(ForeignKey("restaurant_offers.id"), nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    max_unit_price_paise = Column(Integer, nullable=False)
    allow_conditional = Column(Boolean, nullable=False)
    status = Column(String(32), nullable=False, index=True, default="PENDING_THRESHOLD")
    offer_version = Column(Integer, nullable=False)
    request_key = Column(String(100), nullable=False)
    original = Column(String(64), nullable=False)
    created_at = Column(DateTime(True), default=utcnow, nullable=False, index=True)
    updated_at = Column(DateTime(True), default=utcnow, onupdate=utcnow, nullable=False)
    expires_at = Column(DateTime(True), nullable=False)
    withdrawn_at = Column(DateTime(True))
    confirmed_at = Column(DateTime(True))
