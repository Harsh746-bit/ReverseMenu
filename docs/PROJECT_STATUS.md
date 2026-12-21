# ReverseMenu — Project Status

## 1. Completed Functionality

- Modular FastAPI backend (`/api/v1`) with centralized config, structured logging, request IDs, and exception handling.
- PostgreSQL 16 + SQLAlchemy 2.x + Alembic initial migration for all 9 core tables (`roles`, `users`, `campuses`, `collection_points`, `student_profiles`, `restaurant_profiles`, `delivery_partner_profiles`, `sessions`, `audit_logs`).
- Idempotent development seed script (`MIT Academy of Engineering`, 3 collection points, 4 demo accounts).
- Argon2id password hashing, `HttpOnly` opaque server-managed sessions, session rotation, idle/absolute expiration, CSRF protection, rate limiting, and RBAC.
- React + Vite + TypeScript (strict) + Tailwind CSS frontend with shared component library, Landing Page (with illustrative simulator), Login Page, and 4 role-protected dashboard foundations.
- Docker Compose (`postgres`, `backend`, `frontend`) and GitHub Actions CI workflow.
- Comprehensive documentation in `docs/`.

## 2. Mock / Illustrative Functionality

- **Swiggy MCP Adapter (`MCP_MODE=mock`):** Returns synthetic `Mock` diagnostics and `mock.catalog.ping` tool; no real Swiggy endpoints or orders.
- **Landing Page Price Simulator:** Illustrative client-side simulator for Maharaja Veg Thali (43 -> 50 participants, ₹84 -> ₹79).

## 3. Integrated marketplace

Restaurant offers, tier calculations, student commitments, order locking, simulation, kitchen, events, rider workflow, admin console and the synthetic forecast benchmark are implemented on feature/pricing-engine. See [progress](CODEX_PROGRESS.md) and [review](REVIEW.md).

## 4. Pending

Member 1 owns demand creation, aggregation, recommendations and student UI consumption. Live MCP, hosted verification, real financial services, physical handover identity and cross-offer route optimization remain outside the verified demonstration.
