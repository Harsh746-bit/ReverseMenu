# ReverseMenu — Multi-Laptop Integration Guide

## 1. Local Development vs. Shared Staging

| Mode | Database & Backend | Frontend | When to Use |
| --- | --- | --- | --- |
| **Local Development** | Each laptop runs its own Docker PostgreSQL + FastAPI | `http://localhost:5173` -> `http://localhost:8000/api/v1` | Daily feature work by Member 1, 2, 3 |
| **Shared Staging Demo** | Single deployed FastAPI + PostgreSQL | Each laptop points `VITE_API_URL` to staging API (or uses deployed frontend) | Three-laptop live rehearsal |

## 2. Synchronizing Code Across Three Laptops

1. Harsh (Member 3) merges `feature/foundation` into `develop`.
2. Member 1 and Member 2 run `git fetch origin` and `git merge origin/develop` into their feature branches.
3. Any Alembic migration added to `database/migrations/versions/` is applied via `docker compose exec backend alembic upgrade head`.

## 3. Three-Laptop End-to-End Demo Flow (Phase 02+ Target)

1. **Member 1 (`/student`):** Signs in as `student@example.test`, posts a vegetarian dinner request at MITAOE Hostel Gate.
2. **Member 2 (`/restaurant`):** Signs in as `restaurant@example.test`, views anonymized demand, and publishes a tiered Maharaja Veg Thali offer (₹109 down to ₹79 at 50 meals).
3. **Member 3 (`/admin` & `/delivery`):** Loads 43 regular + 6 conditional commitments; Member 1 submits the 50th commitment (₹80 cap) to unlock **₹79** across all laptops, locks the batch, simulates payment, and completes campus delivery.
