# Admin operations

Sign in as admin and open /admin. The overview and operations APIs project registered accounts, supply, current offers, paid meal value, pre-refund savings, recorded payouts, failures, refunds and active trips. Disabled synthetic participants are excluded from registrations. The labelled demo environment includes synthetic activity in totals. Demand monitoring shows fixture demand only.

Search any table, sort by its headings, page through results and open View for details. Restaurants allows demo approval and suspension. Order batches assigns a rider when pickup is ready and settles after the last delivery. Transactions retries capture and accepts refunds in paise. Audit logs and marketplace events are separate. Settings is read-only. The pricing demo appears only when the server enables it. See [walkthrough](DEMO_GUIDE.md).

The operations endpoint currently assembles tables server-side in memory with client pagination. Activity shows the latest 100 events. Use server paging and incremental aggregates before scaling.
