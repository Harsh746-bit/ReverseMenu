# ReverseMenu • Team development guide

**Temporary README for the three-person team** · [GitHub repository](https://github.com/Harsh746-bit/ReverseMenu)

Students request meals within a budget. Restaurants compete to serve the group. Each student confirms an offer, and the whole group can unlock a lower price as eligible orders increase.

**First demo goal** — Create one campus dinner request, publish a restaurant offer and show the price change from ₹84 to ₹79 on three laptops. Use demo accounts and simulated payments.

This starter contains a folder structure, Git exclusions and this guide. The application, APIs, database, tests and integrations described below are planned work. Empty folders contain a removable `.gitkeep` so Git tracks them. There is no app to launch yet.

## 1. Start here

| Member | First branch | First pull request | Ready when |
| --- | --- | --- | --- |
| 1 · Student and AI | `feature/student-ai` | Student form and demand API | A student can submit a veg thali request and see its ID |
| 2 · Restaurant and marketplace | `feature/restaurant` | Demand inbox and offer editor | A restaurant can open that demand and submit quantity tiers |
| 3 · Harsh, core and integration | `feature/core-mcp` | Shared app, roles, database and API examples | Both teammates can run a fresh clone and sign in separately |

**Start together.** Harsh sets up the shared project first. While he works, Member 1 drafts the demand form and example request. Member 2 uses that same example to design the inbox and pricing form. Agree on field names before connecting the screens.

### Harsh's first handoff

- [ ] Confirm both teammates have repository access and that the starter is on `develop`. If the starter is on the default branch and `develop` is absent, create it from the starter commit using the commands below. If it already exists, merge the starter there through a pull request.
- [ ] Create one React app and one FastAPI app. Register the four routes, create role checks and add a health endpoint. Provide one demo account per role.
- [ ] Add a local PostgreSQL service, initial Alembic migration and repeatable demo seed. Include one campus, one collection point and a sample offer.
- [ ] Publish request examples, error responses, shared UI components and a common API client. Add a safe `.env.example` and exact install, start, migration, seed and test commands in `docs/DEVELOPMENT_SETUP.md`.
- [ ] Verify the setup from a clean clone. Merge the foundation into `develop`, share the commit and have both teammates sync. Continue pricing work on a fresh branch.
- [ ] Check authorized Swiggy MCP access early. Record available tools, limitations and mock behavior in `docs/MCP_INTEGRATION.md`.

Run once **only if develop is missing**, from the updated default branch containing this starter.

```powershell
git fetch origin
git branch -a
git switch -c develop
git push -u origin develop
```

## 2. Connect three laptops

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
# Member 2
git switch --no-track -c feature/restaurant origin/develop
# Member 3
git switch --no-track -c feature/core-mcp origin/develop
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
- **Handoff** — Give Member 2 an anonymized demand summary. Send the selected offer and private spending cap to Member 3. Display server prices and order status.

### Member 2 • Restaurant experience

- **Files** — `frontend/src/restaurant/`, `backend/restaurants/`, `backend/offers/`, `backend/forecasting/`, `tests/restaurant/`.
- Build restaurant profiles, service areas, demand filters and the offer editor. Include contents, preparation time, expiry, capacity and descending price tiers.
- Rank compatible offers by affordability (35%), rating (25%), reliability (20%), preparation time (10%) and meal fit (10%). Use normalized scores. Label demo ratings and forecasts.
- Show the restaurant contribution before overheads. A ₹62 payout minus ₹48 variable cost gives ₹14 per meal, or ₹700 for 50. Compare later forecasts to a historical average.
- **Handoff** — Send validated tiers to Member 3. Read the locked quantity before starting preparation. For 50 thalis with three rotis each, show 150 rotis. Publish kitchen updates through pickup.

### Member 3 • Harsh, core system and integration

- **Files** — `frontend/src/admin/`, `frontend/src/delivery/`, shared frontend infrastructure, `backend/core/`, `backend/authentication/`, `backend/pricing/`, `backend/commitments/`, `backend/orders/`, `backend/payments/`, `backend/deliveries/`, `backend/admin/`, `backend/notifications/`, `backend/integrations/mcp/`, `tests/core/` and `tests/integration/`.
- Own authentication, server-side role checks, database migrations, pricing, conditional commitments, order locking, simulated payments, refunds, settlements and real-time events.
- Build admin monitoring for approvals, batches, failures, payouts, disputes and audit history. Build delivery assignments, capacity checks, pickup, collection verification and completion.
- **Handoff** — Publish the shared API schema and demo data, review migrations with module owners, deploy staging and verify each role sees only permitted data.

**Shared work** — Coordinate changes to routing, dependency lockfiles, `frontend/src/shared/`, `authentication/`, `services/`, `hooks/` and `components/` under `frontend/src/`. Keep migration and seed files in `database/`, synthetic data in `datasets/` and decisions in `docs/`. In Antigravity, specify your role, exact folders and one task. Review the diff for unrelated rewrites.

## 4. Shared technical agreements

Use React, Vite, TypeScript, Tailwind and Framer Motion for one frontend with `/student`, `/restaurant`, `/admin` and `/delivery`. Use FastAPI, Pydantic, SQLAlchemy, Alembic and PostgreSQL in one modular backend. Plan for Docker Compose, Pytest and GitHub Actions. Add Redis only when needed for shared state or event delivery.

**Proposed API** — All HTTP routes below use the prefix `/api/v1`. Freeze examples together in `docs/API_CONTRACTS.md` before implementation. Store money as integer paise. Use timestamps with time zones, display campus times in IST and derive identity from the authenticated session.

| Owner | Method and route | Consumer and result |
| --- | --- | --- |
| 1 | `POST /demands` and `POST /demands/match` | Student receives a demand ID or compatible groups |
| 1 | `GET /demands` | Restaurant receives eligible aggregate demand without personal caps |
| 2 | `POST /offers` and `GET /offers?demand_id=101` | Student sees eligible offers and tier details |
| 3 | `POST /commitments` and `DELETE /commitments/{id}` | Student joins or withdraws before closing |
| 3 | `GET /pricing/{offer_id}` | All relevant panels obtain the latest versioned price |
| 3 | `POST /batches/{id}/lock` | Authorized service freezes price and quantity at closing |
| 2 | `PATCH /kitchen/{batch_id}/status` | Restaurant updates preparation and pickup readiness |
| 3 | `PATCH /deliveries/{id}/status` | Assigned rider records pickup and handover |

Example private commitment for one meal with an ₹80 ceiling, sent to `POST /api/v1/commitments`.

```json
{"offer_id": 201, "quantity": 1, "max_unit_price_paise": 8000, "allow_conditional": true}
```

Return the student's own commitment status privately. Publish only the aggregate state to authorized subscribers. After reconnecting, fetch the latest snapshot and ignore stale versions.

```json
{"event": "price.updated", "offer_id": 201, "version": 8, "eligible_meals": 50, "unit_price_paise": 7900}
```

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

## 7. Three-laptop rehearsal

| Step | Who acts | What the team checks |
| --- | --- | --- |
| 1 | Member 1 requests a vegetarian dinner at MITAOE Hostel Gate for 7:30 PM | Member 2 sees the demand in the inbox |
| 2 | Member 2 submits the thali offer with a 6:30 PM cutoff | Member 1 sees the offer and Member 3 sees an open batch |
| 3 | Harsh loads 43 regular and six conditional demo commitments | Member 1 joins with an ₹80 cap and all three screens show ₹79 |
| 4 | Harsh advances the demo clock to closing and simulates payment | Kitchen receives exactly 50 meals once |
| 5 | Member 2 marks the batch ready | Harsh opens a separate rider session and completes pickup and delivery |
| 6 | Member 1 checks history and Harsh checks admin totals | One student saved ₹50 and the batch value is ₹3,950 |

If screens disagree, check the staging API URL, offer ID, role and WebSocket connection. Fetch the pricing snapshot. If it is current, inspect event delivery. If it is stale, inspect the backend transaction and staging database.

Before replacing this temporary README, move the team workflow into `docs/`. Write the public README around verified features, working setup commands, a demo, known limitations and the actual MCP capabilities.
