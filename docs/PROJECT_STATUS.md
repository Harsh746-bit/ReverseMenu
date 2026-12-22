# ReverseMenu status

The campus marketplace uses PostgreSQL for student profiles, structured group requests, private commitments, price snapshots, orders, kitchen batches, trips, parcels and settlement. Harsh maintains all modules. See [setup and demonstrations](DEMO_GUIDE.md), [verification](TESTING.md) and [progress](AUTONOMOUS_PROGRESS.md).

## Running locally

Use Node and FastAPI through Docker Compose with PostgreSQL and the deadlines service. Upgrade to 20261221_0005. Configure at least one active campus and collection point for registration. Development seed data supplies MIT Academy of Engineering, three collection points and four role accounts. Student sign-up fixes the account role server-side. Email ownership and college enrollment are unverified.

## Boundaries

The restaurant demand inbox combines live aggregates with separately labeled development fixtures. Stage and Practice use controlled synthetic participants. Ratings, forecasts, money movements, rider earnings and settlement are illustrative. The Swiggy adapter remains mock or disabled. The parser recognizes common quantities, budget phrases and 12-hour times. Students review the structured meal before submitting. Dietary filters use tags and text exclusions and cannot certify allergens.

Hosted deployment, external payments, provider credentials, load testing, event retention and real-world incident handling remain outside the competition rehearsal.
