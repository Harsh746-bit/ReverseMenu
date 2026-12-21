# ReverseMenu

Students request meals within a budget. Restaurants compete to serve the group. Each student confirms an offer, and the whole group can unlock a lower price as eligible orders increase.

Harsh maintains the student, restaurant, admin and rider applications. The four roles use a shared FastAPI service, PostgreSQL, WebSockets and a deadline worker. Separate browser profiles keep sessions independent.

- [Local setup and walkthroughs](docs/DEMO_GUIDE.md)
- [Development setup](docs/DEVELOPMENT_SETUP.md)
- [Student contracts](docs/STUDENT_INTEGRATION_CONTRACT.md)
- [Implementation status and limitations](docs/PROJECT_STATUS.md)
- [Testing](docs/TESTING.md)

## Campus marketplace

Start at /login and choose Create a student account. Set a campus, pickup point, diet and budgets. Post structured meal requests or review the local parser's suggestions. Similar requests are ranked by food (35%), time (25%), budget (20%) and location (20%). Joining a request records interest. Confirming an offer authorizes a simulated purchase.

Restaurants receive aggregate quantities and publish decreasing price tiers. At cutoff, the worker locks the batch. Simulated payment confirmation releases kitchen prep. Admin assigns a rider, students verify individual parcels, then admin settles the batch. All payments, settlement, third-party ordering and partner earnings are simulated.

## Development

Clone the repository and switch to develop. Run the linked Docker setup, apply migrations and use development seed data only in a local environment. Do not commit environment files or publish the demo. Use feature branches and pull requests into develop. The existing release review is [PR #4](https://github.com/Harsh746-bit/ReverseMenu/pull/4).

## Pricing rules and acceptance tests

| Eligible meals | 10–19 | 20–29 | 30–39 | 40–49 | 50–60 |
| --- | --- | --- | --- | --- | --- |
| Final price per meal including charges | ₹109 | ₹99 | ₹89 | ₹84 | ₹79 |

For each offer, check the lowest price first. Count valid commitments that meet that price, including conditional ones. Respect capacity and the student's authorized quantity. Choose the cheapest feasible tier. If none qualifies, keep the room pending. Recalculate after each join or withdrawal until closing.

- 43 students authorize ₹84 each. The displayed price is ₹84.
- Six more authorize ₹80 each. They remain pending. The seventh unlocks ₹79 for all 50.
- One of those seven withdraws before closing. The first 43 return to ₹84 and the remaining six wait. Nobody pays above their cap.
- Restore the 50th commitment and lock once. The batch value is ₹3,950. Against a comparable ₹129 reference, savings total ₹2,500. Track platform revenue separately.
- Reject expired offers. Prevent duplicate joins and simultaneous requests from exceeding 60 meals. Lock inside a database transaction and make payment retries safe.
- If the minimum fails at closing, cancel and release simulated holds. If payment fails after locking, flag it for resolution without repricing other students. Keep the kitchen on hold until resolved.
- Verify that another restaurant cannot change this batch and another student cannot read a private cap.

## Checks

Run the backend and frontend suites before integration. GitHub Actions checks pull requests targeting develop and main.

## Rehearsal

Follow the [isolated golden scenario](docs/DEMO_GUIDE.md).
