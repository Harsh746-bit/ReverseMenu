# Restaurant & Marketplace Handoff (`feature/restaurant`)

## Completed Work (Phase 03A + 03B)
1. **30-Record Demo Campus Marketplace:** `GET /api/v1/restaurants/demands` serves 30 dynamic IST demo demand clusters (`is_demo: true`) with realistic WebP food photography (`frontend/src/restaurant/assets/food/`).
2. **Kitchen Confirmation Guard:** Backend and frontend block `PENDING -> PREPARING` transitions until an offer is `LOCKED` with `locked_quantity > 0` (`400 BATCH_NOT_CONFIRMED`).
3. **Capacity Validation:** Backend (`CAPACITY_EXCEEDED`) and frontend (`CreateOfferPage.tsx`, `DemandDetailDrawer.tsx`) prevent offers exceeding `profile.maximum_capacity`, clearly surface capacity shortfalls, and disclose partial-fulfillment caps.
4. **5-Step Dynamic Offer Wizard:** Configurable add/remove pricing tiers, strict descending-price validation in integer paise, variable cost preview, and loss-tier warnings.

## Remaining Mock / Quota-Limited Functionality
- **Food Photography Quota:** 13 categories have dedicated generated WebP photos; 9 categories (`Chole Bhature`, `Paratha`, `Misal Pav`, `Idli Vada`, `Chicken Rice Bowl`, `Egg Rice`, `Veg Pulao`, `Dal Khichdi`, `Vegan Meals`) map to their closest culinary match in `foodImages.ts` due to `HTTP 429 RESOURCE_EXHAUSTED` on the image-generation model (documented in `frontend/src/restaurant/assets/food/MANIFEST.md`).
- **Demo Data Providers:** `GET /api/v1/restaurants/demands` (`is_demo: true`), `GET /api/v1/forecast` (`is_demo: true`), and `GET /api/v1/offers` (`is_demo_rating: true`).

## Remaining Integration Dependencies
- **Member 1:** Replace `build_demo_campus_demands()` in `backend/restaurants/service.py` with live anonymized `demand_clusters` queries.
- **Member 3:** On `POST /api/v1/batches/{id}/lock`, set `RestaurantOffer.status = "LOCKED"`, populate `KitchenBatch.locked_quantity`, and enforce single-seat allocation without duplicates.

## Member 1 Modules Untouched
`frontend/src/student/`, `backend/students/`, `backend/demands/`, `backend/recommendations/`, and `tests/student/` were not modified.
