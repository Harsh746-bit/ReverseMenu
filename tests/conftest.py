"""Shared Pytest fixtures using an isolated PostgreSQL test database."""

from collections.abc import Generator
import os

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.orm import Session, sessionmaker

from backend.core.database import Base, get_db
from backend.core.security import auth_rate_limiter
from backend.main import app
from database.seeds.seed_dev import run_seed

# Import all models so Base.metadata is complete
import backend.core.models  # noqa: F401
import backend.authentication.models  # noqa: F401
import backend.students.models  # noqa: F401
import backend.restaurants.models  # noqa: F401
import backend.deliveries.models  # noqa: F401
import backend.admin.models  # noqa: F401


def _resolve_test_database_url() -> str:
    explicit = os.getenv("TEST_DATABASE_URL")
    if explicit:
        return explicit

    base_url = os.getenv("DATABASE_URL")
    if base_url:
        parsed = make_url(base_url)
        db_name = parsed.database or "reversemenu"
        if not db_name.endswith("_test"):
            parsed = parsed.set(database=f"{db_name}_test")
        return parsed.render_as_string(hide_password=False)

    return "postgresql+psycopg://reversemenu:reversemenu_dev_pass@postgres:5432/reversemenu_test"


TEST_DATABASE_URL = _resolve_test_database_url()
_parsed_test_url = make_url(TEST_DATABASE_URL)
if not (_parsed_test_url.database or "").endswith("_test"):
    raise RuntimeError(f"Refusing to run destructive test setup on non-test database: {_parsed_test_url.database}")


def _ensure_test_database_exists() -> None:
    admin_url = _parsed_test_url.set(database="postgres")
    admin_engine = create_engine(admin_url, isolation_level="AUTOCOMMIT")
    target_db = _parsed_test_url.database
    try:
        with admin_engine.connect() as conn:
            exists = conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :name"),
                {"name": target_db},
            ).scalar()
            if not exists:
                conn.execute(text(f'CREATE DATABASE "{target_db}"'))
    finally:
        admin_engine.dispose()


_ensure_test_database_exists()
test_engine = create_engine(TEST_DATABASE_URL, pool_pre_ping=True)
TestingSessionLocal = sessionmaker(bind=test_engine, autocommit=False, autoflush=False, expire_on_commit=False)


@pytest.fixture(scope="session", autouse=True)
def setup_test_schema() -> Generator[None, None, None]:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    with TestingSessionLocal() as db:
        run_seed(db)
        db.commit()
    yield
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()


@pytest.fixture(autouse=True)
def reset_rate_limiter() -> None:
    auth_rate_limiter.reset()


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
