# ReverseMenu • Team development guide

**Temporary README for the two-person team** · [GitHub repository](https://github.com/Harsh746-bit/ReverseMenu)

Students request meals within a budget. Restaurants compete to serve the group. Each student confirms an offer, and the whole group can unlock a lower price as eligible orders increase.

Harsh owns restaurant, admin, delivery and core engineering. Member 1 owns student and AI work. Start with the [local setup and competition walkthrough](docs/DEMO_GUIDE.md), [student contract](docs/STUDENT_INTEGRATION_CONTRACT.md) and [status](docs/PROJECT_STATUS.md).

## 1. Current integration

Restaurant PR #2 is on develop. Dependent core work is grouped on feature/pricing-engine. The synthetic pricing console and delivery demonstration operate independently of live demand ingestion. All transactions are simulated.

## 2. Connect two laptops

**Code travels through GitHub. Live orders travel through the shared API.** Each person needs Git and their own GitHub account. Use Antigravity or VS Code. Open the repository root so everyone uses the same project.

### First setup on each laptop

Once the starter is on `develop`, run these commands in PowerShell from your projects directory. Skip cloning if you already have a checkout. In that case, open it and run `git fetch origin`.

```powershell
git clone --branch develop https://github.com/Harsh746-bit/ReverseMenu.git
Set-Location ReverseMenu
git status
```

Run **only your own line** once to create your first branch. To resume an existing local branch use `git switch` followed by its name.

```powershell
# Member 1
git switch --no-track -c feature/student-ai origin/develop
# Harsh
git switch feature/pricing-engine

```

### Independent work and live testing

| Mode | Each laptop uses | What teammates see |
| --- | --- | --- |
| Local development | Local frontend, local API and separate PostgreSQL data | Only merged code after syncing. Local orders stay private |
| Integration demo | One deployed frontend or local frontends pointed at the same deployed API and WebSocket service | The same batch, price and status from one staging database |

Harsh shares the staging URL and demo access privately. Sign in as different roles. The laptops can use different networks. A localhost URL refers to the laptop running that browser. Never put database passwords or API secrets in frontend settings.

## 3. Folder ownership and responsibilities

Each member owns their screens, backend routes, validation and tests. Coordinate shared files in a small pull request before changing an interface another person uses.

### Member 1 • Student experience

- **Files** — `frontend/src/student/`, `backend/students/`, `backend/demands/`, `backend/recommendations/`, `tests/student/`.
- Build onboarding, preferences, campus selection and manual demand creation first. Add natural-language input with a review step. Preserve required items, diet and collection window.
- Group compatible requests. Rank potential matches by food similarity (35%), time (25%), budget (20%) and location (20%). Reject incompatible mandatory requirements before scoring.
- Build the live room, offer comparison, voting, commitment and withdrawal controls, budget tracker, savings, notifications and history. A vote alone never commits a student.
- **Handoff** — Give Harsh an anonymized demand summary. Submit the selected offer and private cap only to the commitments API. Display server prices and order status.

### Harsh • Restaurant experience

- **Files** — `frontend/src/restaurant/`, `backend/restaurants/`, `backend/offers/`, `backend/forecasting/`, `tests/restaurant/`.
- Build restaurant profiles, service areas, demand filters and the offer editor. Include contents, preparation time, expiry, capacity and descending price tiers.
- Rank compatible offers by affordability (35%), rating (25%), reliability (20%), preparation time (10%) and meal fit (10%). Use normalized scores. Label demo ratings and forecasts.
- Show the restaurant contribution before overheads. A ₹62 payout minus ₹48 variable cost gives ₹14 per meal, or ₹700 for 50. Compare later forecasts to a historical average.
- **Handoff** — Publish validated tiers through the offers API. Read the locked quantity before starting preparation. For 50 thalis with three rotis each, show 150 rotis. Publish kitchen updates through pickup.

### Harsh • Core system and integration

- **Files** — `frontend/src/admin/`, `frontend/src/delivery/`, shared frontend infrastructure, `backend/core/`, `backend/authentication/`, `backend/pricing/`, `backend/commitments/`, `backend/orders/`, `backend/payments/`, `backend/deliveries/`, `backend/admin/`, `backend/notifications/`, `backend/integrations/mcp/`, `tests/core/` and `tests/integration/`.
- Own authentication, server-side role checks, database migrations, pricing, conditional commitments, order locking, simulated payments, refunds, settlements and real-time events.
- Build admin monitoring for approvals, batches, failures, payouts, disputes and audit history. Build delivery assignments, capacity checks, pickup, collection verification and completion.
- **Handoff** — Publish the shared API schema and demo data, review migrations with module owners, deploy staging and verify each role sees only permitted data.

**Shared work** — Coordinate changes to routing, dependency lockfiles, `frontend/src/shared/`, `authentication/`, `services/`, `hooks/` and `components/` under `frontend/src/`. Keep migration and seed files in `database/`, synthetic data in `datasets/` and decisions in `docs/`. In Antigravity, specify your role, exact folders and one task. Review the diff for unrelated rewrites.

## 4. Shared technical agreements

Use React, Vite, TypeScript, Tailwind and Framer Motion for one frontend with `/student`, `/restaurant`, `/admin` and `/delivery`. Use FastAPI, Pydantic, SQLAlchemy, Alembic and PostgreSQL in one modular backend. Plan for Docker Compose, Pytest and GitHub Actions. Add Redis only when needed for shared state or event delivery.

See [API contracts](docs/API_CONTRACTS.md) and [room events](docs/WEBSOCKET_EVENTS.md). Use integer paise, timestamps with time zones and authenticated session identity. Keep budgets private. Use an idempotency key for commitment creation.

**Swiggy MCP** — Keep the adapter server-side. Use only tools discovered through approved access. Label mock results visibly. Keep bidding, commitments and pricing in ReverseMenu. Simulate payments and deliveries for the demo. Never place real orders during tests.

## 5. Pricing rules and acceptance tests

| Eligible meals | 10–19 | 20–29 | 30–39 | 40–49 | 50–60 |
| --- | --- | --- | --- | --- | --- |
| Final price per meal including charges | ₹109 | ₹99 | ₹89 | ₹84 | ₹79 |

For each offer, check the lowest price first. Count valid commitments that meet that price, including conditional ones. Respect capacity and the student's authorized quantity. Choose the cheapest feasible tier. If none qualifies, keep the room pending. Recalculate after each join or withdrawal until closing.

- [ ] 43 students authorize ₹84 each. The displayed price is ₹84.
- [ ] Six more authorize ₹80 each. They remain pending. The seventh unlocks ₹79 for all 50.
- [ ] One of those seven withdraws before closing. The first 43 return to ₹84 and the remaining six wait. Nobody pays above their cap.
- [ ] Restore the 50th commitment and lock once. The batch value is ₹3,950. Against a comparable ₹129 reference, savings total ₹2,500. Track platform revenue separately.
- [ ] Reject expired offers. Prevent duplicate joins and simultaneous requests from exceeding 60 meals. Lock inside a database transaction and make payment retries safe.
- [ ] If the minimum fails at closing, cancel and release simulated holds. If payment fails after locking, flag it for resolution without repricing other students. Keep the kitchen on hold until resolved.
- [ ] Verify that another restaurant cannot change this batch and another student cannot read a private cap.

## 6. Daily Git workflow

Start in your own feature branch with a clean working tree. Commit or stash unfinished edits before merging.

```powershell
git status
git fetch origin
git merge origin/develop
```

Build one change and run the relevant tests. Stage your changes interactively with the following commands. Use `git add` with the exact file path for new files. Replace the example commit message.

```powershell
git add -p
git diff --cached
git commit -m "Add student demand form and validation"
git push -u origin HEAD
```

1. Open a pull request with **base develop** and your feature branch as the source. Include what changed, how to test it, results and any API or migration impact.
2. Ask the affected teammate to review. If a merge conflicts, run `git status`, resolve each marked file together, stage the resolved paths and complete the merge. Use `git merge --abort` to cancel an unfinished merge if necessary. Never force-push shared branches.
3. After merging, start the next task from updated `origin/develop` using a new branch name. Keep the default stable branch for tested releases.
4. End the day by sharing your pull request link, what works, what is blocked and what the next member needs.

## 7. Rehearsal

Follow the [isolated golden scenario](docs/DEMO_GUIDE.md).
