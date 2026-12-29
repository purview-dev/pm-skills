# Systems architecture and domain design

**Outcome:** Approved or explicitly proposed system design with validated architecture models, decisions, invariants and fitness checks; unresolved choices visible.

Read `<pm-setup skill>/references/delivery.md`, existing code/models, ADRs, engineering principles, approved requirements/constraints. No source changes unless separately authorised.

1. Model scope, actors, external systems, container/module boundaries and dependency direction. Establish ubiquitous language, capabilities/bounded contexts, entities/value objects/aggregates where appropriate, state transitions, invariants, identity and ownership. Model workflows, sync/async, failure/retry/idempotency, concurrency, consistency and error boundaries.
2. Compare feasible designs including smallest/reuse/no change against quality attributes, complexity, scale, cost, constraints, reversibility and migration. Record material choices through pm-adr, not duplicate rationale.
3. Use established architecture-as-code (LikeC4/C4 or Mermaid) for only needed context/container/component/deployment/dynamic/state/sequence views. Validate with native tooling (e.g. LikeC4 validator), cross-check actual implementation and describe divergence. No mandatory stack.
4. Define data lifecycle/classification/retention, permission/tenancy/trust boundaries, security/privacy and abuse cases, availability/failure/rollback, deployment topology and measurable quality budgets as relevant. Use contracts operation for interface contracts. Link PS/AC, ADR and risk IDs.
5. Define fitness functions, dependency/invariant, migration/compatibility tests and acceptance. Order useful slices by dependencies/risk/value. For adopted index register architecture/contract artifacts, review actual hashes. Verify model/design files, native validator results or unvalidated limitations.
