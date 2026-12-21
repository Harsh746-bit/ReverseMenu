"""Delivery partner profile ORM model (Member 3 domain)."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.core.constants import AvailabilityStatus, VerificationStatus
from backend.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class DeliveryPartnerProfile(Base):
    __tablename__ = "delivery_partner_profiles"
    __table_args__ = (
        CheckConstraint("maximum_meal_capacity > 0", name="ck_delivery_capacity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    vehicle_type: Mapped[str] = mapped_column(String(64), nullable=False, default="Two-wheeler")
    maximum_meal_capacity: Mapped[int] = mapped_column(Integer, nullable=False, default=15)
    availability_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=AvailabilityStatus.AVAILABLE.value
    )
    verification_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=VerificationStatus.PENDING.value
    )
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = relationship("User", lazy="joined")
