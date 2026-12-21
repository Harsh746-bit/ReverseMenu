# Dynamic pricing engine

The implementation in backend/pricing uses existing PriceTier rows. Quote version advances only when aggregate fields change. Offer version tracks authorized terms separately. Restaurant and offer row locks serialize edits. Active participation blocks material changes except explicit cancellation. The next shortfall uses the whole-meal allocation at the candidate price. Commitments are considered by ascending server ID. Skip a group that cannot fit and consider later smaller groups. The offer ceiling is bounded by the restaurant profile. Each locked batch reserves its quantity from cutoff to delivery end, excluding the end instant. Subtract the peak concurrent reservation from the profile ceiling. Separate synthetic scenarios do not compete. Locking or releasing a batch refreshes overlapping open quotes inside the same transaction. The worker orders by deadline then offer ID. Concurrent manual closes serialize on the profile lock.

## 1. Core Business Rules

1. **Integer Paise:** All prices and budgets are stored and calculated in integer paise (`INR 1 = 100 paise`).
2. **Private Maximum Budgets:** A student's `max_unit_price_paise` is never exposed to restaurants or other students.
3. **Conditional Commitments:** Students may submit `allow_conditional: true` with a `max_unit_price_paise` below the current displayed price. Conditional commitments remain `PENDING_THRESHOLD` until enough eligible commitments exist to unlock a tier at or below their cap.
4. **Lowest Feasible Tier Selection:** Evaluate tiers from lowest `unit_price_paise` to highest. A tier `(minimum_quantity, unit_price_paise)` is feasible if the sum of whole eligible meal quantities in active commitments with `max_unit_price_paise >= unit_price_paise` (capped at restaurant `capacity`) is `>= minimum_quantity`.
5. **Withdrawal & Recalculation:** Before the offer deadline, a student may withdraw; the engine immediately recalculates the lowest feasible tier.
6. **Transactional Batch Locking:** At closing, `POST /api/v1/batches/{id}/lock` locks the offer inside a database transaction (`SELECT ... FOR UPDATE`), freezes `locked_unit_price_paise` and `locked_quantity`, and prevents any further price changes.
7. **Idempotent Payment Simulation:** Payment retries use an idempotency key; no student can ever be charged above their authorized `max_unit_price_paise`.

## 2. Reference Scenario (43 Regular + 7 Conditional)

### Restaurant Pricing Tiers (`offer_id: 201`, `capacity: 60`)

| Meal Count | Unit Price (INR) | Unit Price (Paise) |
| --- | --- | --- |
| 10–19 | ₹109 | `10900` |
| 20–29 | ₹99 | `9900` |
| 30–39 | ₹89 | `8900` |
| 40–49 | ₹84 | `8400` |
| 50–60 | ₹79 | `7900` |

### Step-by-Step Resolution

1. **43 students** commit with `max_unit_price_paise: 8400`.
   - At ₹79 (`7900`): 43 < 50 (not feasible).
   - At ₹84 (`8400`): 43 >= 40 (feasible). **Displayed price: ₹84.**
2. **6 conditional students** join with `max_unit_price_paise: 8000, allow_conditional: true`.
   - At ₹79 (`7900`): 43 + 6 = 49 < 50 (not feasible yet; 6 students wait in `PENDING_THRESHOLD`).
   - At ₹84 (`8400`): only 43 qualify (the 6 have cap ₹80 < ₹84). **Displayed price remains ₹84.**
3. **7th conditional student** joins with `max_unit_price_paise: 8000, allow_conditional: true`.
   - At ₹79 (`7900`): 43 + 7 = 50 >= 50 (feasible!).
   - **All 50 commitments unlock ₹79 (`7900` paise).** Total batch value = `50 * ₹79 = ₹3,950`. Compared to ₹129 reference (`₹6,450`), collective savings = `₹2,500`.
4. **Withdrawal check:** If 1 of the 7 withdraws before closing, eligible count at ₹79 drops to 49, so the first 43 revert to ₹84 and the remaining 6 return to `PENDING_THRESHOLD`.
