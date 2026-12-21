# Restaurant & Marketplace Implementation Report (Phase 03B)

> **Branch:** `feature/restaurant`  
> **Owner:** Harsh Bhanarkar (Member 2 scope: `frontend/src/restaurant/`, `backend/restaurants/`, `backend/offers/`, `backend/forecasting/`, `tests/restaurant/`)

## 1. Phase 03B Visual Polish & Marketplace Consistency
- **Realistic Indian Food Photography (`frontend/src/restaurant/assets/food/`):** Replaced abstract SVG plates with 13 locally bundled, watermark-free WebP food photographs (`maharaja-veg-thali.webp`, `paneer-thali.webp`, `north-indian-dinner.webp`, `chicken-biryani.webp`, `veg-biryani.webp`, `rajma-chawal.webp`, `pav-bhaji.webp`, `masala-dosa.webp`, `poha.webp`, `upma.webp`, `paneer-rice-bowl.webp`, `sandwiches.webp`, `jain-meals.webp`) + `MANIFEST.md` and `FALLBACK_DISH_IMAGE`.
- **Overview KPIs & Charts (`OverviewPage.tsx`, `ForecastingPage.tsx`):** Updated KPI labels (`Active Demands`, `Student Interest`, `Active Offers`, `Confirmed Meals`, `Kitchen Usage`, `Contribution`), applied Indian locale formatting (`1,101`, `12,500`, `1,25,000`), removed internal DB terminology, labelled student counts as `"Expressions of interest"`, and formatted chart dates as `21 Dec`.
- **Sidebar & Header (`RestaurantShell.tsx`, `restaurant.css`):** Added restaurant-scoped `.rm-dark-scrollbar` thin dark scrollbar, collapsible desktop sidebar toggle, and zero clipping at `1280x800`.
- **Demand Card & Detail Drawer (`DemandCard.tsx`, `DemandDetailDrawer.tsx`, `MarketplacePage.tsx`):** Prominent 2-column Requested Qty & Budget/Meal block, `16:10` lazy-loaded images with hover zoom, fixed `Highest Demand` select wrapping at `1280x800`, and visual capacity bar capped at 100% with separate `Required capacity: X%` and `Capacity shortfall: Y meals`.
- **Capacity Business Rule (`CreateOfferPage.tsx`):** Prevents submitting `maximum_capacity > profile.maximum_capacity` and displays explicit partial-fulfillment disclosure when a demand exceeds kitchen capacity.
