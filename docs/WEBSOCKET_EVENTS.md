# Committed events

Connect to /api/v1/ws/rooms/{room} on the API WebSocket origin using the session cookie and an allowed Origin. Use admin for administrators, user-{authenticated user id} for private notifications including restaurant and rider updates, or offer-{offer id} for student, restaurant and admin aggregate updates. Development scenario rooms require admin access. Invalid subscriptions close with 1008. HTTP session expiry and revocation are rechecked while connected.

```json
{"event":"price.updated","room_id":"offer-201","offer_id":201,"version":412,"data":{"offer_id":201,"version":8,"status":"OPEN","current_unit_price_paise":8400,"eligible_meals":43,"waiting_meals":6,"maximum_capacity":60,"next_threshold":50,"next_unit_price_paise":7900,"additional_eligible_meals_needed":1}}
```

Outer version is the committed event cursor, inner version is per-offer pricing history. On connection.established refresh HTTP snapshots. Discard older versions. Reconnect with exponential backoff up to 30 seconds. Other events are invalidations with an empty object or a synthetic count. Refresh the authorized resource. No cap or code is included.

Events include offer.created, offer.updated, commitment.created, commitment.updated, commitment.withdrawn, commitment.cancelled, batch.locked, batch.cancelled, payment.completed, payment.failed, payment.released, refund.completed, preparation.started, preparation.completed, delivery.assigned, delivery.updated, delivery.started, delivery.completed and batch.settled. Students receive collection.ready and collection.confirmed. Price changes invalidate active participants’ private queries. Campus requests refresh via HTTP every four seconds for students and five for restaurants.

The PostgreSQL outbox commits atomically. A short advisory lock orders event inserts. Web workers poll committed rows about once per second per connection with no process-local subscription state. Recovery refreshes current state instead of replaying offline notifications. Plan retention, indexing and load tests before scaling.
