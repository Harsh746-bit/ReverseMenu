"""ORM model for restaurant demand forecasts (Member 2)."""

from datetime import date, datetime, timezone

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column

from backend.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class DemandForecast(Base):
    __tablename__ = "demand_forecasts"
    __table_args__ = (
        Index("ix_demand_forecasts_restaurant_date", "restaurant_profile_id", "forecast_date"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    campus_id: Mapped[int] = mapped_column(ForeignKey("campuses.id", ondelete="CASCADE"), nullable=False)
    restaurant_profile_id: Mapped[int] = mapped_column(
        ForeignKey("restaurant_profiles.id", ondelete="CASCADE"), nullable=False
    )
    forecast_date: Mapped[date] = mapped_column(Date, nullable=False)
    meal_window: Mapped[str] = mapped_column(String(32), nullable=False, default="Dinner")
    predicted_meals: Mapped[int] = mapped_column(Integer, nullable=False)
    historical_avg_meals: Mapped[int] = mapped_column(Integer, nullable=False)
    confidence_score: Mapped[float] = mapped_column(Numeric(4, 2), nullable=False, default=0.82)
    is_demo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=utcnow)
