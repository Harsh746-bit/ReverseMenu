# Two-developer ownership

| Developer | Responsibility | Protected or owned areas |
| --- | --- | --- |
| Member 1 | Student application and AI | frontend/src/student, backend/students, backend/demands, backend/recommendations, tests/student |
| Harsh Bhanarkar | Restaurant, marketplace, core, admin, rider, integration | Restaurant, admin and delivery UI, shared services, infrastructure, authentication, pricing through settlement, forecasting, MCP, database, documentation, restaurant/core/integration tests |

Coordinate shared route, API, session, CI, migration and dependency changes by pull request. Check remote updates and alembic heads before migrations. Preserve Member 1's boundaries. Use feature/student-ai for student work and feature/pricing-engine for the current dependent core work. Target develop for review, keep main stable. No direct pushes to shared branches. See [integration guide](INTEGRATION_GUIDE.md).
