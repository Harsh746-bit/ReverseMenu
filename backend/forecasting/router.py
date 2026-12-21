"""Demand forecasting HTTP route (Member 2)."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from backend.authentication.models import User
from backend.core.constants import RoleName
from backend.core.dependencies import get_db, require_roles
from backend.core.schemas import SuccessResponse
from backend.forecasting.schemas import ForecastSummaryData
from backend.forecasting.service import get_restaurant_forecast


router = APIRouter(prefix="/forecast", tags=["Forecasting"])


@router.get("", response_model=SuccessResponse[ForecastSummaryData])
def get_forecast(
    current_user: User = Depends(require_roles(RoleName.RESTAURANT)),
    db: Session = Depends(get_db),
) -> SuccessResponse[ForecastSummaryData]:
    return SuccessResponse(
        data=get_restaurant_forecast(db, current_user),
        message="Demand forecast retrieved",
    )
