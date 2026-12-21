# ReverseMenu — System Architecture

> **Tagline:** Your Demand. Your Budget. Better Prices Together.  
> **Competition:** Swiggy Food for Thought 2.0 (Phase 01 Foundation)

## 1. Architectural Pattern

ReverseMenu uses a **modular monolith** architecture:
- **Single React + Vite + TypeScript frontend** serving all four roles (`/student`, `/restaurant`, `/delivery`, `/admin`) plus public landing (`/`) and authentication (`/login`).
- **Single FastAPI backend** organized into domain modules under `/api/v1`, sharing a centralized database, session authentication, exception handling, and structured logging layer in `backend/core/`.
- **Single PostgreSQL 16 database** managed via SQLAlchemy 2.x and Alembic migrations.

## 2. High-Level Architecture Diagram

```mermaid
flowchart LR
    Browser["Browser (React + Vite + TS)"] -->|HTTPS / Credentials + CSRF| API["FastAPI Modular Monolith (/api/v1)"]
    Browser -->|Authenticated WS| WS["WebSocket Manager (/api/v1/ws/rooms/{id})"]
    API --> Core["backend/core (Config, Security, DB, Exceptions)"]
    API --> Auth["backend/authentication (Argon2id + HttpOnly Sessions)"]
    API --> M1["Member 1 Modules (students, demands, recommendations)"]
    API --> M2["Member 2 Modules (restaurants, offers, forecasting)"]
    API --> M3["Member 3 Modules (pricing, commitments, orders, payments, deliveries, admin)"]
    API --> MCP["backend/integrations/mcp (Swiggy MCP Adapter - Mock Mode)"]
    Auth --> DB[("PostgreSQL 16")]
    M1 --> DB
    M2 --> DB
    M3 --> DB
```

## 3. Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, TypeScript (strict), Tailwind CSS, Framer Motion, React Router 6, TanStack Query 5, Axios, React Hook Form, Zod, Lucide React, Vitest, React Testing Library |
| Backend | Python 3.12 (Docker), FastAPI, Pydantic v2, Pydantic Settings, SQLAlchemy 2.x, Alembic, Psycopg 3, Argon2id (`argon2-cffi`), Uvicorn, Pytest, HTTPX |
| Infrastructure | Docker Engine, Docker Compose, PostgreSQL 16 Alpine, GitHub Actions CI |

## 4. Module Boundaries & Data Flow

1. **Request Lifecycle:** Every HTTP request receives an `X-Request-ID` in `RequestContextMiddleware`, passes CORS validation, resolves dependencies (`get_db`, `get_current_user`, `require_roles`, `verify_csrf`), executes service/repository logic, and returns a standardized `SuccessResponse` or `ErrorResponse`.
2. **Authentication Flow:** `POST /api/v1/auth/login` verifies Argon2id password hashes, rotates any prior session, persists a hashed opaque token in `sessions`, and sets `HttpOnly` (`reversemenu_session`) + `reversemenu_csrf` cookies.
3. **Real-Time Foundation:** `backend/core/websocket.py` provides an authenticated room-based WebSocket endpoint (`/api/v1/ws/rooms/{room_id}`) for Phase 02+ live price and batch events.
