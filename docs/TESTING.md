# ReverseMenu â€” Testing & Quality Assurance

## 1. Automated Test Commands

### Backend (Pytest + Isolated PostgreSQL `_test` DB)
```powershell
docker compose exec backend pytest -v
```
Tests automatically create/reset only the isolated `reversemenu_test` database and never touch the main `reversemenu` database.

### Frontend (TypeScript, ESLint, Vitest, Production Build)
```powershell
Set-Location frontend
npm run typecheck
npm run lint
npm run test
npm run build
```

## 2. Role Authorization Matrix

| Endpoint / Route | Unauthenticated | `STUDENT` | `RESTAURANT` | `DELIVERY` | `ADMIN` |
| --- | --- | --- | --- | --- | --- |
| `/api/v1/health` | `200` | `200` | `200` | `200` | `200` |
| `/api/v1/auth/me` | `401` | `200` | `200` | `200` | `200` |
| `/api/v1/students/me` | `401` | `200` | `403` | `403` | `403` |
| `/api/v1/restaurants/me` | `401` | `403` | `200` | `403` | `403` |
| `/api/v1/deliveries/me` | `401` | `403` | `403` | `200` | `403` |
| `/api/v1/admin/overview` | `401` | `403` | `403` | `403` | `200` |
| `/api/v1/integrations/mcp/status` | `401` | `403` | `403` | `403` | `200` |

## 3. Manual Verification Checklist

- [ ] Landing page loads at `/` and interactive simulator updates price from â‚¹84 (43) to â‚¹79 (50).
- [ ] All 4 demo accounts sign in at `/login` and redirect to their role dashboards.
- [ ] Reloading a dashboard preserves session via `HttpOnly` cookie (`GET /api/v1/auth/me`).
- [ ] Logging out revokes the session and redirects to `/login`.
- [ ] Responsive layouts verified at `375px`, `768px`, `1280px`, and `1440px` without horizontal overflow.

## Marketplace verification

Run docker compose exec -T backend python -m pytest -v. PostgreSQL fixtures recreate tables only in a database ending in _test. Never point TEST_DATABASE_URL at valuable data. Check migration replay separately on a fresh database. test_lock.py uses separate connections and a barrier. test_golden.py covers 43 + 6 + 1, withdrawal, relock protection via service tests, simulated capture, preparation, trip planning, handovers and settlement. test_domains.py rehearses sibling HTTPS origins. Frontend tests use Testing Library and Vitest with mocked API responses.

Headless Edge used a separate seeded API and UI on localhost ports 8013 and 5182. The walkthrough used all three partner roles and exercised refresh, sign-out, kitchen, payment, trip and settlement flows. Checked admin, price monitor, simulation, restaurant overview, offers, forecasting, kitchen, finance, delivery, history and settlement layouts at 375×812, 768×1024, 1280×800, 1440×900 and 1920×1080. No page-width overflow or broken loaded images were detected. The rerun logged no unexpected console errors or failed requests. The harness excludes expected unauthenticated session checks, cancelled requests and early socket-close messages. Screenshots remain local under .rmqa. This was a development rehearsal, not a hosted browser test.

## Student marketplace regression

Run `docker compose exec -T backend python -m pytest -q` with an isolated test database. The 47 tests include matching weights, private budgets, duplicate participation, linked offer validation, partial capture compensation, split trips, incorrect codes and replay rejection. Frontend lint, typecheck, 16 tests and production build run through the commands in CI.

Edge used separate authenticated contexts against a fresh PostgreSQL database and a two-second sweep of the same deadline worker. The [student walkthrough](DEMO_GUIDE.md) used two students, a restaurant, an admin and a rider. A copied invitation led through registration, one immediate and one conditional commitment changed ₹109 to ₹99, and the two private handovers preceded settlement and Reorder. The separate controlled scenario completed all four trips and displayed ₹700. Student home and room plus the partner rehearsal were checked at 375, 768, 1280, 1440 and 1920 pixels for horizontal overflow and broken images. No WhatsApp message or external transaction was sent.
