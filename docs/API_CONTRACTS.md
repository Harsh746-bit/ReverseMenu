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
| `GET /api/v1/health` | Harsh | Public | Service liveness check |
| `GET /api/v1/health/database` | Harsh | Public | PostgreSQL `SELECT 1` connectivity check |
| `GET /api/v1/auth/csrf` | Harsh | Public | Issue CSRF cookie & token |
| `POST /api/v1/auth/login` | Harsh | Public (Rate-limited) | Authenticate, rotate session, set `HttpOnly` cookie |
| `POST /api/v1/auth/logout` | Harsh | Cookie + `X-CSRF-Token` | Revoke active session and clear cookies |
| `GET /api/v1/auth/me` | Harsh | Cookie | Restore current authenticated user |
| `GET /api/v1/campuses` | Harsh | Public | List active campuses |
| `GET /api/v1/collection-points` | Harsh | Public | List collection points (optional `?campus_id=`) |
| `GET /api/v1/students/me` | Member 1 | `STUDENT` | Fetch student profile & budgets |
| `GET /api/v1/restaurants/me` | Harsh | `RESTAURANT` | Fetch restaurant profile & capacity |
| `GET /api/v1/deliveries/me` | Harsh | `DELIVERY` | Fetch rider profile & capacity |
| `GET /api/v1/admin/overview` | Harsh | `ADMIN` | Live DB counts, health, MCP status, audit logs |
| `GET /api/v1/integrations/mcp/status` | Harsh | `ADMIN` | Swiggy MCP diagnostics (`Mock`/`Disabled`/`Connected`/`Unavailable`) |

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

## 3. Implemented marketplace APIs

All paths below use /api/v1. Mutations require X-CSRF-Token. See [private examples and errors](STUDENT_INTEGRATION_CONTRACT.md) and [events](WEBSOCKET_EVENTS.md).

| Role | Methods and paths | Purpose |
|---|---|---|
| Restaurant | GET /restaurants/demands, PATCH /restaurants/me, POST /restaurants/profitability/calculate, GET /forecast | Synthetic inbox, settings, illustrative planning and forecasts |
| Restaurant | POST /offers, PATCH /offers/{id}, GET /kitchen/batches, PATCH /kitchen/{id}/status | Publish or edit terms and prepare paid orders |
| Student, restaurant, admin | GET /offers, /offers/{id}, /pricing/{offer_id} | Offer details and versioned aggregate |
| Student | POST /commitments, GET /commitments/me, PATCH or DELETE /commitments/{id} | Private authorization and withdrawal |
| Student | GET /orders, /orders/{id} | Order items, status, payment and delivery history |
| Participant, owning restaurant or admin | GET /batches/{id} | Aggregate frozen terms |
| Admin | POST /batches/{id}/lock or /batches/{id}/settle | Deadline and settlement |
| Owner or admin | POST /orders/{id}/simulate | Capture or fail. Only admin can refund or release |
| Admin | GET /admin/operations, POST /admin/restaurants/{id}?approved=true, POST /admin/demo | Operational tables, demo moderation and sandbox controls |
| Admin | POST /deliveries/plan/{batch_id}?rider_user_id=3 | Plan trips for a verified rider |
| Delivery | GET /deliveries/trips, POST /deliveries/availability?available=true, POST /deliveries/trips/{id} | Work queue and transitions |

Use status PREPARING or READY_FOR_PICKUP in a kitchen PATCH. For delivery send status, quantity on pickup and code on handover. See [delivery states](DELIVERY_SYSTEM.md). Swagger contains request schemas.
