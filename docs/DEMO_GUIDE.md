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

If a handover code expires, renew it. Resolve failed captures under Transactions.

## Student-led rehearsal

1. Use separate browser profiles for two students, a restaurant, an administrator and a rider. In the first student session, choose New request and enter “2 roti with dal under ₹110”. Select Fill details. Check quantities, Vegetarian, Hostel Gate and a pickup window two hours ahead. Post the request and copy its link.
2. Open that link in another profile, choose Create a student account, use the same campus, diet and pickup point, then join the demand. Each student enters their own private maximum.
3. Under Restaurant → Campus Demands choose Students only. Find Roti + Dal and create an offer. Leave the requested contents and time intact. Set a two-minute cutoff, keep the first two tiers only, and set their minimum quantities to one and two at ₹109 and ₹99. Publish.
4. The first student confirms one meal immediately with a ₹110 limit. The second selects conditional participation at ₹99. Both see ₹99. Withdrawing before cutoff restores ₹109. Rejoin before the cutoff for the two-person run.
5. Keep deadlines running. Open Orders after cutoff and simulate both checkouts. For a recovery rehearsal, fail one payment and retry it. Alternatively cancel from Admin → Transactions to refund every captured payment and release outstanding authorizations. A canceled batch ends here.
6. Restaurant → Kitchen shows four rotis and two dal portions. Start preparation and mark ready. Under Admin → Order batches assign a rider. Accept, arrive at restaurant, confirm two meals, start delivery and arrive at campus.
7. Each student reads their own parcel ID and code in Orders. The rider selects the corresponding parcel and enters its code. Verify that the first handover leaves the trip active. After the second, settle from Order batches and inspect Settlements. Check student savings, history and Reorder.

The development-only 50-person scenario above is independent. Use a fresh scenario or filter by batch when comparing totals.
