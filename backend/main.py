"""ReverseMenu FastAPI application entrypoint."""

from fastapi import APIRouter, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from backend.pricing.router import router as pricing_router
from backend.commitments.router import router as commitments_router
from backend.orders.router import router as orders_router
from backend.admin.demo import router as demo_router
from backend.admin.operations import router as operations_router
from backend.admin.router import router as admin_router
from backend.authentication.router import router as auth_router
from backend.core.config import get_settings
from backend.core.exceptions import register_exception_handlers
from backend.core.logging import configure_logging
from backend.core.middleware import RequestContextMiddleware
from backend.core.router import router as core_router
from backend.core.websocket import ws_router
from backend.deliveries.trips import router as trips_router
from backend.deliveries.router import router as deliveries_router
from backend.integrations.mcp.router import router as mcp_router
from backend.restaurants.router import router as restaurants_router
from backend.offers.router import kitchen_router, router as offers_router
from backend.forecasting.router import router as forecasting_router
from backend.students.router import router as students_router


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(debug=settings.DEBUG)

    application = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description="ReverseMenu — Demand-driven campus food marketplace API (Phase 01 Foundation).",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    application.add_middleware(RequestContextMiddleware)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "X-CSRF-Token", "X-Request-ID", "Authorization", "Idempotency-Key"],
    )

    register_exception_handlers(application)

    api_v1 = APIRouter(prefix=settings.API_V1_PREFIX)
    api_v1.include_router(core_router)
    api_v1.include_router(auth_router)
    from backend.demands.router import router as demands_router
    api_v1.include_router(demands_router)
    api_v1.include_router(students_router)
    api_v1.include_router(restaurants_router)
    api_v1.include_router(offers_router)
    api_v1.include_router(kitchen_router)
    api_v1.include_router(forecasting_router)
    api_v1.include_router(deliveries_router)
    api_v1.include_router(trips_router)
    api_v1.include_router(admin_router)
    api_v1.include_router(operations_router)
    api_v1.include_router(demo_router)
    api_v1.include_router(mcp_router)
    api_v1.include_router(ws_router)

    api_v1.include_router(pricing_router)
    api_v1.include_router(commitments_router)
    api_v1.include_router(orders_router)
    application.include_router(api_v1)
    return application


app = create_app()
