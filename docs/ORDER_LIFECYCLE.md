# Orders and kitchen

The offer ID is the order batch ID. Kitchen trackers have a separate ID. Publishing creates only a provisional kitchen tracker. The deadline worker scans scheduled offers every ten seconds. Legacy offers with no collection window require replacement or explicit scheduling before accepting commitments. The development clock advances straight to the deadline for its isolated offer.

Manual and scheduled closes acquire the restaurant and offer row locks in that order. Under that lock the service rechecks eligibility, prices and caps, creates a single batch with immutable terms, one order per eligible commitment, item quantities, status history and an authorized simulation payment. Duplicate calls read the existing batch. Failure rolls back all writes and queued events. The worker retries unresolved offers. No valid threshold at closing produces MINIMUM_NOT_REACHED with no orders. This includes unavailable or missed delivery windows.

LOCKED → PAYMENT_PENDING → PAYMENT_CONFIRMED → PREPARING → READY_FOR_PICKUP → OUT_FOR_DELIVERY → DELIVERED → SETTLED. PAYMENT_FAILED returns to resolution at the frozen price. An admin can release an entirely uncaptured batch. Refunds are available after delivery and before settlement.

The kitchen receives a positive quantity only after all captures. Its PENDING tracker then shows confirmed, and the owning restaurant can advance to PREPARING and READY_FOR_PICKUP. The last verified collection sets HANDED_OVER. Delivery completion lives on the batch. Totals multiply each structured item by confirmed meals. No recipe estimates enter preparation.
