## Scope

Harsh's integrated feature branch depends on the restaurant implementation merged in #2. Adds private conditional commitments, serialized pricing, deadline locking, a simulation ledger, paid kitchen guard, PostgreSQL event rooms, admin controls, rider trips and an evaluated synthetic forecasting fallback.

## Database and deployment

Apply 20261221_0003 after 0002. Run the deadline worker alongside the API. Existing offers without a scheduled window require reissue. Read docs/DEPLOYMENT.md before any hosted release.

## Verification

Local PostgreSQL migrations from empty and existing schemas passed. Backend 40 tests and frontend 14 tests passed. TypeScript, lint and production builds passed with the documented warnings. Headless Edge completed the synthetic workflow through settlement. See docs/DEMO_GUIDE.md and docs/TESTING.md.

## Review boundaries

No protected Member 1 files changed. Live student demand data is pending the contract in docs/STUDENT_INTEGRATION_CONTRACT.md. MCP remains mock or disabled pending authorized specifications. Payments and handovers are simulations. Trips consolidate orders within one offer. Analytics currently use in-memory projections. Public deployment and merge require separate review.
