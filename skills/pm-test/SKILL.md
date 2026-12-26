---
name: pm-test
description: Use when planning, writing or reviewing tests for a change, or when execution needs regression or acceptance evidence.
---

# pm-test

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Use the risk profile in `<pm-setup skill>/references/assurance.md`.
Use the project's test framework and existing conventions; do not require
PM setup for direct work. In an active item this is an execute substep,
not a new claim or scope change.

1. Identify behaviour, criterion IDs, risk and applicable constraints.
   Discover the actual test commands and baseline (including existing
   failures); do not invent them. Select the smallest meaningful checks.
2. For a defect, reproduce it with an automated or observable failing
   regression check before changing code wherever practical. For new
   deterministic behaviour use test-first: observe failure for the
   intended reason, implement minimally, observe success, refactor and
   rerun. Never delete pre-existing user code for having been written first.
3. For exploratory UI, migrations, external services, or genuinely
   untestable paths, state the limitation and use a relevant alternative
   (manual, contract, sandbox, smoke or rollback check). Do not represent
   a skipped test as passing. Convert validated prototype behaviour into
   meaningful checks before promotion.
4. Match assurance to risk: boundaries, invalid inputs, negative paths,
   invariants/property checks, permissions, concurrency, failure recovery,
   performance, observability and accessibility as relevant. For high
   assurance require explicit failure-mode coverage, source-backed
   constraints, and an independent review when possible. Do not use
   a model prediction as safety or legal evidence.
5. Check test quality: assertions observe real behaviour, mocks represent
   known contracts, fixtures are isolated, test-only production changes
   are justified, no weakened assertion, no arbitrary sleep when a
   bounded condition can be observed. Stabilize nondeterminism by finding
   the cause via pm-debug, not retries that conceal failure.
6. Record red/green outcomes, command, revision, relevant criterion,
   environment, scope, limitations and remaining checks. Hand results
   back to pm-execute or pm-verify. Never mark completion yourself.
