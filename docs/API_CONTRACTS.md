# ReverseMenu — API Contracts (`/api/v1`)

All endpoints return a consistent JSON envelope:

**Success:**
```json
{
  "success": true,
  "data": {},
  "message": "Request completed"
}
```

**Error:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request",
    "details": []
  }
}
```

---

## 1. Implemented Working APIs (Phase 01)

| Method & Path | Owner | Auth | Purpose |
| --- | --- | --- | --- |
| `GET /api/v1/health` | Member 3 | Public | Service liveness check |
| `GET /api/v1/health/database` | Member 3 | Public | PostgreSQL `SELECT 1` connectivity check |
| `GET /api/v1/auth/csrf` | Member 3 | Public | Issue CSRF cookie & token |
| `POST /api/v1/auth/login` | Member 3 | Public (Rate-limited) | Authenticate, rotate session, set `HttpOnly` cookie |
| `POST /api/v1/auth/logout` | Member 3 | Cookie + `X-CSRF-Token` | Revoke active session and clear cookies |
| `GET /api/v1/auth/me` | Member 3 | Cookie | Restore current authenticated user |
| `GET /api/v1/campuses` | Member 3 | Public | List active campuses |
| `GET /api/v1/collection-points` | Member 3 | Public | List collection points (optional `?campus_id=`) |
| `GET /api/v1/students/me` | Member 1 / 3 | `STUDENT` | Fetch student profile & budgets |
| `GET /api/v1/restaurants/me` | Member 2 / 3 | `RESTAURANT` | Fetch restaurant profile & capacity |
| `GET /api/v1/deliveries/me` | Member 3 | `DELIVERY` | Fetch rider profile & capacity |
| `GET /api/v1/admin/overview` | Member 3 | `ADMIN` | Live DB counts, health, MCP status, audit logs |
| `GET /api/v1/integrations/mcp/status` | Member 3 | `ADMIN` | Swiggy MCP diagnostics (`Mock`/`Disabled`/`Connected`/`Unavailable`) |

Swagger OpenAPI UI: `http://localhost:8000/docs`

---

## 2. Planned APIs (Phase 02+ Contracts)

### Member 1 — Student & AI (`backend/demands/`, `backend/recommendations/`)

- **`POST /api/v1/demands`** (`STUDENT`, CSRF)
  - Purpose: Create a manual or NLP-parsed meal demand.
  - Request: `{"campus_id": 1, "collection_point_id": 1, "meal_title": "Veg Thali", "dietary_tag": "Vegetarian", "max_budget_paise": 8500, "window_start": "2026-12-21T19:00:00+05:30", "window_end": "2026-12-21T20:00:00+05:30"}`
  - Response `201`: `{"success": true, "data": {"id": 101, "status": "OPEN"}, "message": "Demand created"}`
  - Errors: `400` invalid window, `422` negative budget.
- **`GET /api/v1/demands`** (`STUDENT` or `RESTAURANT`)
  - Purpose: Students view their demands; restaurants view anonymized campus aggregates without private student caps.
- **`GET /api/v1/demands/{id}`** (`STUDENT` or `RESTAURANT`)
  - Purpose: Fetch demand cluster details and compatible participant count.
- **`POST /api/v1/demands/match`** (`STUDENT`, CSRF)
  - Purpose: Match a student demand against open campus clusters (food similarity 35%, time 25%, budget 20%, location 20%).
- **`POST /api/v1/demands/{id}/join`** (`STUDENT`, CSRF)
  - Purpose: Join an existing compatible demand cluster.
- **`GET /api/v1/recommendations`** (`STUDENT`)
  - Purpose: Return personalized meal/offer recommendations based on dietary preference and budget.

### Member 2 — Restaurant & Marketplace (`backend/offers/`, `backend/forecasting/`)

- **`POST /api/v1/offers`** (`RESTAURANT`, CSRF)
  - Purpose: Publish a bulk offer with descending quantity-based price tiers.
  - Request: `{"demand_cluster_id": 101, "title": "Maharaja Veg Thali", "capacity": 60, "closes_at": "2026-12-21T18:30:00+05:30", "tiers": [{"minimum_quantity": 10, "unit_price_paise": 10900}, {"minimum_quantity": 50, "unit_price_paise": 7900}]}`
- **`GET /api/v1/offers`** (`STUDENT`, `RESTAURANT`, `ADMIN`)
  - Purpose: List offers (supports `?demand_id=101`), ranked by affordability/rating/reliability.
- **`GET /api/v1/offers/{id}`** (`STUDENT`, `RESTAURANT`, `ADMIN`)
  - Purpose: Fetch offer details, items, and tier table.
- **`PATCH /api/v1/offers/{id}`** (`RESTAURANT` owner only, CSRF)
  - Purpose: Update offer before locking (rejected if `LOCKED`).
- **`GET /api/v1/forecast`** (`RESTAURANT`)
  - Purpose: Return demand forecast vs. historical average (clearly labelled demo if synthetic).
- **`PATCH /api/v1/kitchen/{batch_id}/status`** (`RESTAURANT` owner only, CSRF)
  - Purpose: Transition kitchen batch (`PREPARING` -> `READY_FOR_PICKUP` -> `HANDED_OVER`).

### Member 3 — Core Engine, Payments & Delivery

- **`POST /api/v1/commitments`** (`STUDENT`, CSRF)
  - Request: `{"offer_id": 201, "quantity": 1, "max_unit_price_paise": 8000, "allow_conditional": true}`
  - Response: Private commitment status (`ACTIVE` or `PENDING_THRESHOLD`); triggers `price.updated` WS event.
- **`DELETE /api/v1/commitments/{id}`** (`STUDENT` owner only, CSRF)
  - Purpose: Withdraw before offer closing and recalculate tier.
- **`GET /api/v1/pricing/{offer_id}`** (`STUDENT`, `RESTAURANT`, `ADMIN`)
  - Purpose: Return authoritative versioned pricing snapshot (never leaks private caps).
- **`POST /api/v1/batches/{id}/lock`** (`ADMIN` or scheduled lock service, CSRF)
  - Purpose: Transactional lock of batch price and quantity at cutoff.
- **`GET /api/v1/orders`** (`STUDENT`, `ADMIN`)
  - Purpose: List locked student orders.
- **`POST /api/v1/payments/simulate`** (`STUDENT`, CSRF)
  - Purpose: Idempotent simulated payment capture (`mode: "SIMULATED"`).
- **`POST /api/v1/refunds/simulate`** (`ADMIN`, CSRF)
  - Purpose: Simulated refund for cancelled/failed batches.
- **`GET /api/v1/deliveries`** (`DELIVERY`, `ADMIN`)
  - Purpose: List consolidated campus delivery batches.
- **`PATCH /api/v1/deliveries/{id}/status`** (`DELIVERY` assigned rider, CSRF)
  - Purpose: Record `PICKED_UP` and `DELIVERED` at campus collection point.
- **`GET /api/v1/admin/analytics`** (`ADMIN`)
  - Purpose: Aggregated platform GMV, savings, and batch efficiency metrics.
