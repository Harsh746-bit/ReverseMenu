"""Demand forecasting service comparing predicted campus volume to historical averages."""

from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.models import Campus
from backend.forecasting.models import DemandForecast
from backend.forecasting.schemas import ForecastPoint, ForecastSummaryData
from backend.restaurants.service import get_restaurant_profile_by_user


def get_restaurant_forecast(db: Session, user: User) -> ForecastSummaryData:
    profile = get_restaurant_profile_by_user(db, user)
    campus = db.scalar(select(Campus).where(Campus.is_active.is_(True)).order_by(Campus.id))
    campus_name = campus.name if campus else "MIT Academy of Engineering"

    rows = list(
        db.scalars(
            select(DemandForecast)
            .where(DemandForecast.restaurant_profile_id == profile.id)
            .order_by(DemandForecast.forecast_date.asc())
        ).all()
    )

    if rows:
        points = [
            ForecastPoint(
                forecast_date=row.forecast_date,
                meal_window=row.meal_window,
                predicted_meals=row.predicted_meals,
                historical_avg_meals=row.historical_avg_meals,
                confidence_score=float(row.confidence_score),
                is_demo=row.is_demo,
            )
            for row in rows
        ]
        return ForecastSummaryData(
            restaurant_name=profile.restaurant_name,
            campus_name=campus_name,
            is_demo=any(p.is_demo for p in points),
            points=points,
        )

    # Return clearly labelled synthetic 7-day baseline forecast when no historical rows exist
    today = date.today()
    baseline = [
        (46, 38, 0.86),
        (52, 41, 0.88),
        (49, 40, 0.84),
        (55, 44, 0.87),
        (58, 45, 0.89),
        (36, 32, 0.78),
        (42, 35, 0.81),
    ]
    points = [
        ForecastPoint(
            forecast_date=today + timedelta(days=offset),
            meal_window="Dinner",
            predicted_meals=pred,
            historical_avg_meals=hist,
            confidence_score=conf,
            is_demo=True,
        )
        for offset, (pred, hist, conf) in enumerate(baseline)
    ]
    return ForecastSummaryData(
        restaurant_name=profile.restaurant_name,
        campus_name=campus_name,
        is_demo=True,
        points=points,
    )
