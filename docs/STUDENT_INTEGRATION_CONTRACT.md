# Member 1 integration

Use the shared apiClient, credentials included, base /api/v1. GET /auth/csrf returns data.csrf_token. POST /auth/login with email and password rotates the session and CSRF value. After reload call GET /auth/me and GET /auth/csrf. Send X-CSRF-Token on writes. Reauthenticate on 401. Never supply student_id. Use the authenticated student profile at GET /students/me.

## Offer and demand identity

GET /offers?campus_id=1&demand_id=101 filters by campus and demand_cluster_id. GET /offers/201 returns the same detail shape. Use the returned id for pricing, commitments and batch calls. The kitchen and order IDs are separate. The development inbox is synthetic. Use a composite source and ID in client caches, for example demo:101. The backend currently has no live demand FK. Before connecting, agree with Harsh on stable source mapping, collection point, dietary vocabulary, mandatory components and IST window semantics. Do not send personal caps to restaurants. Admin rehearsal offers are isolated and cannot accept student commitments.

```ts
interface Envelope<T> { success: true; data: T; message: string }
interface Offer {
 id: number; version: number; campus_id: number; demand_cluster_id: number|null
 title: string; dietary_tag: string; closes_at: string; is_demo: boolean
 collection_point_id: number|null; delivery_start: string|null; delivery_end: string|null
 items: {item_name:string; quantity_per_meal:number; unit:string}[]
 tiers: {minimum_quantity:number; unit_price_paise:number}[]
}
interface Terms {
 quantity:number; max_unit_price_paise:number; allow_conditional:boolean
 expires_at?:string; required_items?:string[]
}
type Join = Terms & {offer_id:number; offer_version:number}
type PrivateCommitment = Omit<Join,"required_items"> & {
 id:number; updated_at:string; status:"PENDING_THRESHOLD"|"ELIGIBLE"|"WAITLISTED"|"LOCKED"|"WITHDRAWN"|"CANCELLED"|"EXPIRED"
}
interface Quote {
 offer_id:number; version:number; status:string; current_unit_price_paise:number|null
 eligible_meals:number; waiting_meals:number; maximum_capacity:number; available_capacity?:number
 next_threshold:number|null; next_unit_price_paise:number|null
 additional_eligible_meals_needed:number|null
}
```

Only show open, unexpired offers with a collection point and compatible meal and window. GET /pricing/201 returns an aggregate. Check status OPEN before joining. CAPACITY_UNAVAILABLE means locked orders leave insufficient kitchen capacity. available_capacity is the effective offer ceiling after other reservations. Older snapshots can omit it. Null price means pending or unavailable. Do not substitute zero. Use the offer version from /offers for authorization, not the pricing version.

```json
{"success":true,"message":"Request completed","data":{"offer_id":201,"status":"OPEN","current_unit_price_paise":8400,"eligible_meals":43,"waiting_meals":6,"maximum_capacity":60,"next_threshold":50,"next_unit_price_paise":7900,"additional_eligible_meals_needed":1,"version":8}}
```

POST /commitments with a fresh Idempotency-Key header for each distinct join. Reuse that key and body on retry. Example request and private response follow. IDs and timestamps are illustrative.

```json
{"offer_id":201,"offer_version":1,"quantity":1,"max_unit_price_paise":8000,"allow_conditional":true,"required_items":["Roti"]}
```

```json
{"success":true,"message":"Request completed","data":{"id":86,"offer_id":201,"offer_version":1,"quantity":1,"max_unit_price_paise":8000,"allow_conditional":true,"status":"PENDING_THRESHOLD","expires_at":"2027-01-03T12:00:00Z","updated_at":"2027-01-03T11:02:00Z"}}
```

GET /commitments/me lists private rows. PATCH /commitments/86 accepts the Terms shape below. DELETE /commitments/86 takes no body and returns that private row with status WITHDRAWN. No edits after closing.

```json
{"quantity":2,"max_unit_price_paise":8400,"allow_conditional":true,"required_items":["Roti"]}
```

GET /orders and /orders/{id} include quantity, amount_paise, status, terms, payment, refunded_paise, history, kitchen and trips. GET /batches/{offer_id} provides the locked aggregate for participants. POST /orders/{id}/simulate with the following body returns a ledger reference. Refresh orders after writes. Use fail for a simulated failure, then a fresh key for capture. Show simulated handover codes only to authorized participants. Example order excerpt and capture body follow.

```json
{"id":14,"batch_id":201,"quantity":1,"amount_paise":7900,"payment":"CAPTURED","refunded_paise":0,"kitchen":"READY_FOR_PICKUP","status":"READY_FOR_PICKUP","simulation":true,"trips":[{"quantity":15,"status":"ASSIGNED","simulation_code":null}]}
```

```json
{"action":"capture","key":"capture-14-attempt-1"}
```

Subscribe to user-{user.id} and offer-{offer.id} as described in [room events](WEBSOCKET_EVENTS.md). Invalidate private queries on notifications. Scope private query keys to the current account and clear them at sign-out. Handle 403 for forbidden role or CSRF, 404 for unavailable ownership, 409 for conflicts and 422 for invalid fields.

```json
{"success":false,"error":{"code":"CONFLICT","message":"Refresh offer terms.","details":[]}}
```

Live demand ingestion is blocked pending Member 1's implementation. Student screens and demand algorithms are unchanged.
