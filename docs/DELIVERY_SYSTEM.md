# Campus deliveries

An admin plans one ready batch for a verified available rider. Each batch consolidates the participating orders for one pickup, campus collection point and time window. The first trip is ASSIGNED and remaining trips are AVAILABLE. Limit is the selected vehicle's capacity. An available trip can be accepted by another verified compatible rider. Unique batch sequence and one-active-trip constraints prevent duplicates. Separate offers remain separate routes. No cross-offer packing, GPS, travel-time optimizer or external map is used.

ASSIGNED → ACCEPTED → ARRIVED_AT_RESTAURANT → PICKED_UP → OUT_FOR_DELIVERY → ARRIVED_AT_CAMPUS → DELIVERED. REJECT before pickup returns a trip to AVAILABLE. Only the assigned rider advances it. Pickup requires the exact package count. Codes expire after five minutes, allow three attempts and are cleared on completion. REISSUE is allowed after expiry. A student can read the active simulated code in their own batch via order details. Development demo riders see it directly for rehearsal. Replace this shared batch simulation before real delivery. Demo earnings use ₹30 per completed trip, separate from settlement.

Reset archives the selected demo only and cancels its unfinished trips. For a failed handover, renew after expiry. Post-pickup exceptions otherwise need operator review. No personal contact information is returned.
