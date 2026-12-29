# Systems, security and operational assurance

**Outcome:** Actual risk-scoped architecture, compatibility, security, resilience and performance checks against agreed criteria, recorded in existing receipt/evidence.

Read `<pm-setup skill>/references/delivery.md`, approved spec, architecture/contracts, engineering principles, risks and assurance policy. Do not access production or run destructive/security tests without explicit authority and isolated safe environment. Safety boundaries are not tests to relax.

Select checks by risk:

- Architecture: native model validation, actual code drift, dependency/fitness/invariants.
- Contracts: schema validation, generation drift, compatibility/consumer, invalid input/property/integration.
- Security/privacy: assets, trust/data boundaries, threat/abuse cases; auth/tenant isolation, secrets, audit, retention, dependencies, supply chain and least privilege. Safe fixtures and existing scanners, no unsupported certification.
- Resilience/data: migration/rollback, backup/restore, idempotency, ordering, cancellation/timeout, degraded state, integrity/reconciliation.
- Performance/operations: agreed load, latency/resource, health/telemetry, capacity/cost, failure detection/recovery. Local load is not production evidence.

Capture real commands, exits, output, revision, environment and artifacts. A linter doesn't prove safety. Review independent evidence if available/authorised; identify self-review. Mandatory failed/unrun checks block verified completion. Run delivery check/gate and existing receipt/product check for applicable item. Report scope, findings, limits and recovery.
