# Restaurant & Marketplace Handoff (`feature/restaurant`)

## Completed Work (Phase 03A + 03B)
1. **30-Record Demo Campus Marketplace:** `GET /api/v1/restaurants/demands` serves 30 dynamic IST demo demand clusters (`is_demo: true`) with realistic WebP food photography (`frontend/src/restaurant/assets/food/`).
2. **Kitchen Confirmation Guard:** Backend and frontend block `PENDING -> PREPARING` transitions until an offer is `LOCKED` with `locked_quantity > 0` (`400 BATCH_NOT_CONFIRMED`).
3. **Capacity Validation:** Backend (`CAPACITY_EXCEEDED`) and frontend (`CreateOfferPage.tsx`, `DemandDetailDrawer.tsx`) prevent offers exceeding `profile.maximum_capacity`, clearly surface capacity shortfalls, and disclose partial-fulfillment caps.
4. **5-Step Dynamic Offer Wizard:** Configurable add/remove pricing tiers, strict descending-price validation in integer paise, variable cost preview, and loss-tier warnings.

## Campus integration

The inbox merges anonymized student requests with labeled fixtures. Filter by Students only to rehearse real participation. See [workflows](DEMO_GUIDE.md).
