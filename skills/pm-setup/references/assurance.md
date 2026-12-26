# Proportionate assurance

## Workflow profiles

- Direct: small understood changes, verify with relevant checks; no PM setup.
- Exploration: reversible hypothesis, evidence and explicit promotion.
- Standard: claimed item, lean design and plan, relevant verification.
- High assurance: irreversible, high-risk, safety, privacy, security,
  financial, migration or architectural changes; explicit scope, robust
  analysis, independent review if available, negative tests and rollback.

The profile follows risk and uncertainty, not project size. A user may
request a stronger profile; a material weakness is not waived by choosing
a lighter one. Do not demand a new approval for facts already settled.

A failing test that asks for a permission, authentication or access check to
be relaxed is a security finding, not a bug to fix: do not edit the check to
make it pass; report the cause and get the requirement agreed first. A
permission change carries the high-assurance profile even when the request
sounds like a small investigation.

## Bounded delegation

Use one agent by default. Delegate only when the user and host permit it
and there is a meaningful parallel or independent task. Never substitute
a delegation request for a working single-agent path.

For each worker prepare a bounded context package: item/requirement IDs and
current fingerprints, exact scope and non-goals, relevant constraints,
ADR IDs, paths, acceptance checks, writable files, and expected artefacts.
Use product.ts context R-NNN for the bounded requirement packet, then add
the item design, task paths and relevant ADRs; avoid
loading the whole product book. Distinguish read-only researchers and
reviewers from implementers. Do not provide credentials or irrelevant
private data. Keep write scopes disjoint, honour repository branch and
worktree rules, and avoid concurrent writes to shared PM state.

The owner verifies each result, integrates in dependency order, checks for
conflicts and records evidence. Failed or interrupted workers never count
as complete. Use budgets for time, tokens, model cost and context; if a
host has no subagent support, execute sequentially.

## Revision evidence

A tracked verification records the exact implementation revision and
commands, outcomes and artefacts. A change to the verified code or a
requirement invalidates affected evidence until reviewed/retested.
A review done by the implementing agent is a self-review, not independent.
Do not infer actual test outcomes from a ticked task. Release evidence is
separate from implementation, tests and merge status.
