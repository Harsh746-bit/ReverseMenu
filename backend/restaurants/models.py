"""Restaurant profile ORM model (Member 2 domain)."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.core.constants import VerificationStatus
from backend.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class RestaurantProfile(Base):
    __tablename__ = "restaurant_profiles"
    __table_args__ = (
        CheckConstraint("maximum_capacity > 0", name="ck_restaurant_capacity_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    restaurant_name: Mapped[str] = mapped_column(String(200), nullable=False)
    address: Mapped[str] = mapped_column(Text, nullable=False)
    cuisine_type: Mapped[str] = mapped_column(String(100), nullable=False)
    maximum_capacity: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    verification_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=VerificationStatus.PENDING.value
    )
    is_available: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = relationship("User", lazy="joined")
