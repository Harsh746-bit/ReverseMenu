# ReverseMenu — Database Schema & Future Contracts

## 1. Database Rules & Conventions

- **Engine:** PostgreSQL 16 (`timezone-aware` `DateTime(timezone=True)` timestamps).
- **Monetary Values:** Stored strictly as integer **paise** (`INR 1 = 100 paise`). No floating-point currency columns.
- **Security:** No plaintext passwords (Argon2id hashes only) and no plaintext session tokens (HMAC-SHA256 hashes only).
- **ORM Safety:** Reserved SQLAlchemy attribute names (such as `metadata`) are avoided in Python (`AuditLog.event_metadata` maps to DB column `metadata`).

## 2. Implemented Tables (Phase 01)

| Table | Owner | Purpose | Key Constraints & Indexes |
| --- | --- | --- | --- |
| `roles` | Harsh | Role catalog (`STUDENT`, `RESTAURANT`, `DELIVERY`, `ADMIN`) | `name` unique, indexed |
| `users` | Harsh | Central user accounts across all roles | `email` unique & indexed, FK `role_id -> roles.id` |
| `sessions` | Harsh | Server-managed opaque sessions | `hashed_session_token` unique & indexed, `expires_at` indexed, FK `user_id -> users.id` |
| `audit_logs` | Harsh | Security and system audit trail | `actor_user_id`, `action`, `created_at` indexed |
| `campuses` | Harsh | Supported college campuses (e.g., MITAOE) | `name` unique |
| `collection_points` | Harsh | Campus drop-off points (`Hostel Gate`, `Main Gate`, etc.) | FK `campus_id -> campuses.id`, indexed |
| `student_profiles` | Harsh | Campus, collection point, diet, and budget caps in paise | `user_id` unique FK, `monthly_budget_paise >= 0`, `preferred_meal_budget_paise >= 0` |
| `restaurant_profiles` | Harsh / 3 | Kitchen name, cuisine, address, capacity, availability | `user_id` unique FK, `maximum_capacity > 0` |
| `delivery_partner_profiles` | Harsh | Vehicle type, carrying capacity, availability | `user_id` unique FK, `maximum_meal_capacity > 0` |

## 3. Entity Relationship Diagram (Implemented vs. Planned)

```mermaid
erDiagram
    roles ||--o{ users : assigns
    users ||--o{ sessions : owns
    users ||--o{ audit_logs : triggers
    users ||--o| student_profiles : has
    users ||--o| restaurant_profiles : has
    users ||--o| delivery_partner_profiles : has
    campuses ||--o{ collection_points : contains
    campuses ||--o{ student_profiles : hosts
    collection_points ||--o{ student_profiles : preferred_by
```

## 4. Marketplace revisions

### Student migration 20261221_0004 and parcel backfill 20261221_0005

- student_profiles gains hostel and restrictions with backward-compatible defaults.
- meal_demands holds a single campus, point, diet, window and structured components per cluster.
- demand_members keys private cap and quantity by cluster and authenticated user. Deleting a membership withdraws interest only.
- student_bookmarks stores user, target kind and ID.
- order_parcels stores a unique trip/order pair, allocated quantity, code expiry, attempt count and collection timestamp. The backfill intersects ordered meal ranges for pre-existing trips. Already-arrived riders must renew expired shared codes.

### Harsh — Restaurant migration 20261221_0002
- `restaurant_offers`: `id`, `restaurant_profile_id` (FK), `demand_cluster_id` (nullable external ID), `title`, `description`, `dietary_tag`, `reference_price_paise`, `maximum_capacity`, `minimum_quantity`, `prep_time_minutes`, `closes_at`, `status` (`DRAFT`, `OPEN`, `LOCKED`, `CANCELLED`, `COMPLETED`), `version`.
- `offer_items`: `id`, `offer_id` (FK), `item_name`, `quantity_per_meal`, `unit`.
- `price_tiers`: `id`, `offer_id` (FK), `minimum_quantity`, `unit_price_paise`. Unique `(offer_id, minimum_quantity)`, check `unit_price_paise > 0`.
- `kitchen_batches`: `id`, `offer_id` (FK), `locked_quantity`, `status` (`PENDING`, `PREPARING`, `READY_FOR_PICKUP`, `HANDED_OVER`), `updated_at`.
- `demand_forecasts`: `id`, `campus_id` (FK), `restaurant_profile_id` (FK), `forecast_date`, `predicted_meals`, `confidence_score`, `is_demo`.

### Harsh — Fulfilment migration 20261221_0003

- commitments references users and offers. One live student and offer pair and one request key per student and offer. Pricing history is unique by offer and snapshot version.
- order_batches uses the offer ID as PK. Immutable terms carry meal items, tier schedule, route and delivery window. orders references a unique commitment. order_items and order_status_history reference the order.
- payments has one authorization per order. financial_ledger_entries has a unique reference and per-payment key. refunds references a unique ledger entry. restaurant_settlements is unique per batch.
- delivery_trips uses unique batch and sequence, with a partial unique index on active riders. market_events carries room, offer, event and sanitized data.
- restaurant_offers gains collection_point_id, delivery_start, delivery_end and unique nullable scenario. Legacy rows are preserved. See the [exact migration](../database/migrations/versions/20261221_0003_marketplace.py) for constraints and indexes.

## 5. Migration Commands

```powershell
docker compose exec backend alembic upgrade head
```
