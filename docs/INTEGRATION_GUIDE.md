# Two-developer integration

Independent local PostgreSQL instances isolate development. To rehearse together use one authorized development API, one database and separate browser sessions. Keep CORS and WebSocket origins explicit. Do not publish the demo environment.

Fetch origin, check local changes and synchronize from the reviewed develop branch. Check Alembic heads before adding a revision. Current restaurant dependency was merged in PR #2. See [student contract](STUDENT_INTEGRATION_CONTRACT.md) for the pending demand interface and [development scenario](DEMO_GUIDE.md) for the isolated end-to-end rehearsal. Do not mix a live student with synthetic participants.
