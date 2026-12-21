# Competition walkthrough

Use a local development environment with demo accounts enabled. Keep the restaurant verified and online, capacity at least 60 and the rider online with capacity 15. The local ports verified in this checkout are 5174 and 8000. Use docker compose ps to check overrides. Start at the repository root with your existing development .env.

```powershell
docker compose up -d --build postgres backend
docker compose exec -T backend alembic upgrade head
docker compose exec -T backend python -m database.seeds.seed_dev
docker compose up -d --build frontend deadlines
docker compose exec -T backend python -m database.seeds.scenario open
```

For a fresh Stage rehearsal run the following. It archives only the Stage offer with its simulation history and creates an empty one. It leaves Practice and student-created participation alone.

```powershell
docker compose exec -T backend python -m database.seeds.scenario reset
```

1. Use separate browser profiles for Admin, Restaurant and Delivery so cookies stay separate. Sign in through the development role buttons at /login. Open Admin → Pricing demo → Stage offer. The configured scenario uses Demo Kitchen A, MIT Academy of Engineering in Alandi, Hostel Gate and Maharaja Veg Thali.
2. Load 43 regular, then Add six conditional. Expect ₹84, six waiting and one more eligible meal needed. Add seventh to unlock ₹79. Withdraw the last participant to return to ₹84, then add the seventh again. The three load commands can also be run with regular, six and one in place of open above.
3. Check 50 meals, ₹3,950 batch value and ₹2,500 savings. Advance to deadline, confirm and simulate payments. The controlled clock takes a single step straight to cutoff. No real payment occurs.
4. Restaurant → Kitchen. Verify 150 rotis, 50 paneer, 50 dal and 50 rice. Start Preparing, then Mark Ready for Pickup.
5. Admin → Order batches → Assign rider. The first 15-meal trip is assigned. Delivery → Current → Accept trip. Arrive, confirm the exact count with the kitchen, start delivery and arrive at campus. Enter the displayed simulation code. Repeat from Available, then Current for 15, 15 and 5. Check History.
6. Admin → Order batches → Settle. Settlements shows ₹3,100 payout and ₹700 contribution under the default assumptions. Financial analytics shows aggregate totals across visible batches. Filter by batch in Settlements when rehearsing multiple offers.

If a handover code expires, renew it. Resolve failed captures under Transactions. The dashboard is synthetic and independent of the future student demand API.
