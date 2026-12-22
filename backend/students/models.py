"""Student profile ORM model."""

from datetime import datetime, timezone

from sqlalchemy import Boolean, CheckConstraint, DateTime, ForeignKey, Index, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from backend.core.constants import VerificationStatus
from backend.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class StudentProfile(Base):
    __tablename__ = "student_profiles"
    __table_args__ = (
        CheckConstraint("monthly_budget_paise >= 0", name="ck_student_monthly_budget_non_negative"),
        CheckConstraint("preferred_meal_budget_paise >= 0", name="ck_student_meal_budget_non_negative"),
        Index("ix_student_profiles_campus_id", "campus_id"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    campus_id: Mapped[int] = mapped_column(ForeignKey("campuses.id", ondelete="RESTRICT"), nullable=False)
    preferred_collection_point_id: Mapped[int | None] = mapped_column(
        ForeignKey("collection_points.id", ondelete="SET NULL"), nullable=True
    )
    hostel: Mapped[str] = mapped_column(String(100),server_default="")
    restrictions: Mapped[str] = mapped_column(String(240),server_default="")
    dietary_preference: Mapped[str] = mapped_column(String(64), nullable=False, default="Vegetarian")
    monthly_budget_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    preferred_meal_budget_paise: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    verification_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default=VerificationStatus.PENDING.value
    )
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow, onupdate=utcnow
    )

    user = relationship("User", lazy="joined")
    campus = relationship("Campus", lazy="joined")
    preferred_collection_point = relationship("CollectionPoint", lazy="joined")
