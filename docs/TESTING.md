# ReverseMenu — Testing & Quality Assurance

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

- [ ] Landing page loads at `/` and interactive simulator updates price from ₹84 (43) to ₹79 (50).
- [ ] All 4 demo accounts sign in at `/login` and redirect to their role dashboards.
- [ ] Reloading a dashboard preserves session via `HttpOnly` cookie (`GET /api/v1/auth/me`).
- [ ] Logging out revokes the session and redirects to `/login`.
- [ ] Responsive layouts verified at `375px`, `768px`, `1280px`, and `1440px` without horizontal overflow.
