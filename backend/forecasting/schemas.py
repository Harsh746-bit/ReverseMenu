"""Pydantic schemas for restaurant demand forecasting (Member 2)."""

from datetime import date

from pydantic import BaseModel


class ForecastPoint(BaseModel):
    forecast_date: date
    meal_window: str
    predicted_meals: int
    historical_avg_meals: int
    confidence_score: float | None
    is_demo: bool = True


class ForecastSummaryData(BaseModel):
    restaurant_name: str
    campus_name: str
    is_demo: bool = True
    points: list[ForecastPoint]
    benchmark: dict | None = None
