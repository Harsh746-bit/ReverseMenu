# ReverseMenu — Development Setup Guide (Windows PowerShell)

Follow these steps on **any of the three team laptops** to clone, configure, and run ReverseMenu using Docker Desktop.

## Prerequisites

- Git 2.52+
- Docker Desktop (with WSL2 backend running)
- Node.js 24+ & npm 11+ (optional for running frontend checks directly on host)

## Step-by-Step Setup

### 1. Clone the repository
```powershell
git clone --branch develop https://github.com/Harsh746-bit/ReverseMenu.git
Set-Location ReverseMenu
```

### 2. Confirm branch and create your personal feature branch
```powershell
git branch -a
# Run ONLY your own line once:
# Member 1:
git switch --no-track -c feature/student-ai origin/develop
# Member 2:
git switch --no-track -c feature/restaurant origin/develop
# Member 3:
git switch --no-track -c feature/core-mcp origin/develop
```

### 3. Initialize `.env` from `.env.example`
```powershell
Copy-Item .env.example .env
```
Open `.env` and replace the `replace-with-*` placeholders for `POSTGRES_PASSWORD`, `SESSION_SECRET` (at least 32 random characters), and the `DEMO_*_PASSWORD` values.

### 4. Ensure Docker Desktop is running
```powershell
docker info
```

### 5. Build and start all services
```powershell
docker compose up --build -d
```

### 6. Run Alembic database migrations
```powershell
docker compose exec backend alembic upgrade head
```

### 7. Run the idempotent development seed script
```powershell
docker compose exec backend python -m database.seeds.seed_dev
```

### 8. Access the application
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:8000/api/v1/health
- **Swagger UI:** http://localhost:8000/docs
- **PostgreSQL:** `localhost:5432`

### 9. Sign in with demo accounts
Navigate to http://localhost:5173/login and click any of the four **Development Demo Accounts** buttons (`student@example.test`, `restaurant@example.test`, `delivery@example.test`, `admin@example.test`), or enter the credentials configured in your `.env`.

### 10. Run automated tests
```powershell
# Backend Pytest suite (uses isolated reversemenu_test DB)
docker compose exec backend pytest -v

# Frontend checks (from frontend/)
Set-Location frontend
npm ci
npm run typecheck
npm run lint
npm run test
npm run build
Set-Location ..
```

### 11. View logs, restart, or stop services
```powershell
# View logs
docker compose logs -f backend frontend

# Restart a service
docker compose restart backend

# Stop services (preserves PostgreSQL data volume)
docker compose down
```

> **Important:** Never run `docker compose down -v` or `docker system prune` unless you intentionally want to erase local database data.

## Troubleshooting

- **Port 5173, 8000, or 5432 already in use:** Change `FRONTEND_PORT`, `BACKEND_PORT`, or `POSTGRES_PORT` in `.env`.
- **Database connection refused:** Wait 5–10 seconds for `reversemenu-postgres` healthcheck to pass (`docker compose ps`).
- **Frontend hot reload not detecting edits on Windows:** `CHOKIDAR_USEPOLLING=true` is already enabled in `docker-compose.yml`.
