# Harsh's integration handoff

Use feature/pricing-engine based on e7b0b58. Restaurant dependency #2 is merged. PostgreSQL head is 20261221_0003. [Progress](CODEX_PROGRESS.md) lists milestones and verification. Use [demo instructions](DEMO_GUIDE.md) to start locally or reset only the synthetic Stage scenario. The worker reads scheduled offers. Use distinct browser profiles per role. Never enable the seed against a production database.

Next review the draft PR and CI. Coordinate the anonymized demand source with Member 1 using [this contract](STUDENT_INTEGRATION_CONTRACT.md). Keep synthetic identities separate and review existing unscheduled offers before enabling participation. Live Swiggy, payment processing and public deployment are unavailable. See [release checklist](DEPLOYMENT.md).

[Draft PR #3](https://github.com/Harsh746-bit/ReverseMenu/pull/3) targets develop. [Both Actions jobs](https://github.com/Harsh746-bit/ReverseMenu/actions/runs/50759558767) PASSED on b15c84d. [Implementation report](IMPLEMENTATION_REPORT.md) includes the file manifest and remaining work. REQUIRES REVIEW by Harsh.
