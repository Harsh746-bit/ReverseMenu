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

    from backend.forecasting.report import benchmark

    report = benchmark()
    today = date.today()
    points = []
    for offset in range(7):
        day = today + timedelta(days=offset)
        row = report["week"][day.weekday()]
        points.append(
            ForecastPoint(
                forecast_date=day,
                meal_window=row["peak"],
                predicted_meals=row["meals"],
                historical_avg_meals=row["average"],
                confidence_score=None,
                is_demo=True,
            )
        )
    return ForecastSummaryData(
        restaurant_name=profile.restaurant_name,
        campus_name=campus_name,
        points=points,
        is_demo=True,
        benchmark=report,
    )
