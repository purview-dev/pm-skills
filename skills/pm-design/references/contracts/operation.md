# Executable system contracts

**Outcome:** Machine-readable interface/schema/behavior contracts linked to agreed requirements, with observed validation/compatibility or explicit unrun checks.

Read `<pm-setup skill>/references/delivery.md`, existing contracts, ADRs, data and permissions. Preserve source of truth (code-first generation or contract-first schema), not two editable copies.

1. Identify consumers/providers, boundary behavior, inputs/outputs, validation/invariants, ownership, errors, auth, idempotency, paging, timeouts, versioning. Use chosen OpenAPI, AsyncAPI, JSON Schema, typed domain/configuration, component props/states or infrastructure contracts; document observable positive/negative/boundary examples.
2. Plan compatible evolution or explicitly approved deprecation/migration with impact and rollback. Reuse clients/mocks/validators. For events/data define replay/ordering, schema evolution, retention/integrity/reconciliation.
3. Write/update actual source contract if authorised. Run native validator/generator and compatibility/contract tests, checking generated diffs and consumers. Do not claim unrun implementation checks.
4. Link actual contract, PS/AC, architecture dependencies in index if adopted. Review fingerprint after inspection and validation. Changing contract invalidates dependent designs/evidence; impact before/after change. Record observed result and limitations.
