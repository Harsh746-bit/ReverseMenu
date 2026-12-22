# Conditional commitments

Use the [student contract](STUDENT_INTEGRATION_CONTRACT.md). One active row per student and offer is enforced by a PostgreSQL partial unique index. The offer lock also serializes request-key checks. Replaying the original body with the original key returns the latest status. A changed body or another active request conflicts. PATCH replaces the authorized quantity, unit cap and conditional flag. Send all requirements again. Omitted expiry preserves the existing deadline.

PENDING_THRESHOLD waits for an affordable tier. ELIGIBLE fits the selected tier. WAITLISTED fits the price but exceeds remaining slots. All three may change before closing. A new nonconditional request must afford the resulting price or the first tier when pending. Any later price increase respects the cap. Conditional requests can wait below the first tier, down to the cheapest configured price. Whole commitments retain their original server ID priority on edit.

WITHDRAWN and EXPIRED release participation. Default expiry is inclusive at closing, explicit earlier expiry removes the row. Closing changes selected rows to LOCKED and releases others as CANCELLED. A simulated batch release can cancel locked participation. A cap is private to its owner. The server calculates maximum authorization as quantity multiplied by the unit cap.
