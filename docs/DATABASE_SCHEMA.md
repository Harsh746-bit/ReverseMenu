# ReverseMenu — Database Schema & Future Contracts

## 1. Database Rules & Conventions

- **Engine:** PostgreSQL 16 (`timezone-aware` `DateTime(timezone=True)` timestamps).
- **Monetary Values:** Stored strictly as integer **paise** (`INR 1 = 100 paise`). No floating-point currency columns.
- **Security:** No plaintext passwords (Argon2id hashes only) and no plaintext session tokens (HMAC-SHA256 hashes only).
- **ORM Safety:** Reserved SQLAlchemy attribute names (such as `metadata`) are avoided in Python (`AuditLog.event_metadata` maps to DB column `metadata`).

## 2. Implemented Tables (Phase 01)

| Table | Owner | Purpose | Key Constraints & Indexes |
| --- | --- | --- | --- |
| `roles` | Member 3 | Role catalog (`STUDENT`, `RESTAURANT`, `DELIVERY`, `ADMIN`) | `name` unique, indexed |
| `users` | Member 3 | Central user accounts across all roles | `email` unique & indexed, FK `role_id -> roles.id` |
| `sessions` | Member 3 | Server-managed opaque sessions | `hashed_session_token` unique & indexed, `expires_at` indexed, FK `user_id -> users.id` |
| `audit_logs` | Member 3 | Security and system audit trail | `actor_user_id`, `action`, `created_at` indexed |
| `campuses` | Member 3 | Supported college campuses (e.g., MITAOE) | `name` unique |
| `collection_points` | Member 3 | Campus drop-off points (`Hostel Gate`, `Main Gate`, etc.) | FK `campus_id -> campuses.id`, indexed |
| `student_profiles` | Member 1 / 3 | Campus, collection point, diet, and budget caps in paise | `user_id` unique FK, `monthly_budget_paise >= 0`, `preferred_meal_budget_paise >= 0` |
| `restaurant_profiles` | Member 2 / 3 | Kitchen name, cuisine, address, capacity, availability | `user_id` unique FK, `maximum_capacity > 0` |
| `delivery_partner_profiles` | Member 3 | Vehicle type, carrying capacity, availability | `user_id` unique FK, `maximum_meal_capacity > 0` |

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

## 4. Planned Tables (Phase 02+ Contracts)

### Member 1 (Student & AI)
- `food_preferences`: `id`, `student_profile_id` (FK), `preferred_cuisines`, `spice_level`, `allergens`, `updated_at`.
- `demands`: `id`, `student_user_id` (FK `users.id`), `campus_id` (FK), `collection_point_id` (FK), `meal_title`, `raw_prompt`, `dietary_tag`, `max_budget_paise`, `target_window_start`, `target_window_end`, `status` (`OPEN`, `MATCHED`, `EXPIRED`, `CANCELLED`), `created_at`. Index on `(campus_id, status, target_window_start)`.
- `demand_clusters`: `id`, `campus_id` (FK), `cluster_label`, `total_participants`, `median_budget_paise`, `window_start`, `window_end`, `status`.
- `demand_participants`: `id`, `cluster_id` (FK), `demand_id` (FK), `student_user_id` (FK), `joined_at`. Unique `(cluster_id, student_user_id)`.

### Member 2 (Restaurant & Marketplace)
- `restaurant_offers`: `id`, `restaurant_profile_id` (FK), `demand_cluster_id` (FK nullable), `title`, `description`, `dietary_tag`, `reference_price_paise`, `maximum_capacity`, `minimum_quantity`, `prep_time_minutes`, `closes_at`, `status` (`DRAFT`, `OPEN`, `LOCKED`, `CANCELLED`, `COMPLETED`), `version`.
- `offer_items`: `id`, `offer_id` (FK), `item_name`, `quantity_per_meal`, `unit`.
- `price_tiers`: `id`, `offer_id` (FK), `minimum_quantity`, `unit_price_paise`. Unique `(offer_id, minimum_quantity)`, check `unit_price_paise > 0`.
- `kitchen_batches`: `id`, `offer_id` (FK), `locked_quantity`, `status` (`PENDING`, `PREPARING`, `READY_FOR_PICKUP`, `HANDED_OVER`), `updated_at`.
- `demand_forecasts`: `id`, `campus_id` (FK), `restaurant_profile_id` (FK), `forecast_date`, `predicted_meals`, `confidence_score`, `is_demo`.

### Member 3 (Core Engine, Payments & Delivery)
- `commitments`: `id`, `offer_id` (FK), `student_user_id` (FK), `quantity`, `max_unit_price_paise`, `allow_conditional`, `status` (`ACTIVE`, `PENDING_THRESHOLD`, `WITHDRAWN`, `LOCKED`, `CANCELLED`), `created_at`, `updated_at`. Unique active `(offer_id, student_user_id)`.
- `order_batches`: `id`, `offer_id` (FK unique), `locked_unit_price_paise`, `locked_quantity`, `total_value_paise`, `status` (`LOCKED`, `PAYMENT_PENDING`, `PAID`, `FAILED`, `FULFILLED`), `locked_at`.
- `orders`: `id`, `order_batch_id` (FK), `commitment_id` (FK), `student_user_id` (FK), `unit_price_paise`, `quantity`, `total_paise`, `status`.
- `payments`: `id`, `order_id` (FK), `idempotency_key` (unique), `amount_paise`, `mode` (`SIMULATED`), `status` (`PENDING`, `SUCCEEDED`, `FAILED`), `created_at`.
- `refunds`: `id`, `payment_id` (FK), `amount_paise`, `reason`, `status` (`PENDING`, `COMPLETED`), `created_at`.
- `restaurant_settlements`: `id`, `order_batch_id` (FK), `restaurant_profile_id` (FK), `gross_paise`, `platform_fee_paise`, `net_payout_paise`, `status`.
- `delivery_batches`: `id`, `order_batch_id` (FK), `collection_point_id` (FK), `total_meals`, `status`.
- `delivery_assignments`: `id`, `delivery_batch_id` (FK), `delivery_partner_id` (FK), `pickup_code`, `status` (`ASSIGNED`, `PICKED_UP`, `DELIVERED`), `updated_at`.
- `notifications`: `id`, `user_id` (FK), `title`, `body`, `is_read`, `created_at`.
- `integration_logs`: `id`, `provider` (`SWIGGY_MCP`), `mode`, `operation`, `status`, `payload_summary`, `created_at`.

## 5. Migration Commands

```powershell
docker compose exec backend alembic upgrade head
```
