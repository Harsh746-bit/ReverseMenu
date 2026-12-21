# ReverseMenu — Team Ownership & Collaboration Rules

## 1. Directory Ownership Matrix

| Member | Role | Owned Frontend Paths | Owned Backend Paths | Owned Test Paths |
| --- | --- | --- | --- | --- |
| **Member 1** | Student App & AI Engineer | `frontend/src/student/` | `backend/students/`, `backend/demands/`, `backend/recommendations/` | `tests/student/` |
| **Member 2** | Restaurant & Marketplace Engineer | `frontend/src/restaurant/` | `backend/restaurants/`, `backend/offers/`, `backend/forecasting/` | `tests/restaurant/` |
| **Member 3 (Harsh Bhanarkar)** | Technical Lead, Core & Integration | `frontend/src/admin/`, `frontend/src/delivery/`, `frontend/src/shared/`, `frontend/src/authentication/`, `frontend/src/services/`, `frontend/src/components/`, `frontend/src/hooks/` | `backend/core/`, `backend/authentication/`, `backend/pricing/`, `backend/commitments/`, `backend/orders/`, `backend/payments/`, `backend/deliveries/`, `backend/admin/`, `backend/notifications/`, `backend/integrations/mcp/` | `tests/core/`, `tests/integration/` |

## 2. Shared Files Requiring Coordination

Before modifying any shared file, open a small pull request or notify teammates:
- `frontend/src/routes/AppRoutes.tsx`
- `frontend/src/types/api.ts`
- `frontend/package.json` & `frontend/package-lock.json`
- `backend/main.py` & `backend/requirements.txt`
- `database/migrations/` & `database/seeds/`
- `docker-compose.yml` & `.env.example`

## 3. Git Branching Strategy

- `main`: Stable tested releases only.
- `develop`: Shared integration branch.
- `feature/foundation`: Initial Phase 01 common architecture.
- `feature/student-ai`: Member 1 active feature branch.
- `feature/restaurant`: Member 2 active feature branch.
- `feature/core-mcp`: Member 3 active feature branch.

## 4. Daily Git Workflow (PowerShell)

```powershell
git status
git fetch origin
git merge origin/develop
# Work on your owned folders, run tests, then stage & commit:
git add <specific-files>
git commit -m "Describe your focused change"
git push -u origin HEAD
```

Open a Pull Request targeting `develop` and wait for CI checks (`frontend-checks` and `backend-checks`) to pass before merging.
