---
name: pm-analyse
description: Use when reviewing specification quality, completeness, cross-artifact consistency, traceability, or impact of an intended change. Read-only by default; never silently modify agreed requirements.
---

# pm-analyse

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Follow `<pm-setup skill>/references/assurance.md`.

Read the PM rules, the product index and relevant areas, vision, roadmap,
design, engineering principles, ADRs, risks and tests in bounded slices.
Do not interrupt an active workflow except as its named read-only check.

1. Run `bun <pm-specify skill>/scripts/product.ts analyse --root <main worktree>`
   for deterministic findings and coverage. For a standalone book use
   `--root <workspace> --pm-root <book root>`; absent delivery state is not
   a finding. If assessing a change, run
   `impact PS-NNN` too; inspect referencing files and real code/contracts.
2. Check for ambiguous actors, triggers, terms, edge cases, contradictory
   rules, untestable acceptance, unsupported assumptions, missing error
   paths, lifecycle boundaries, privacy, accessibility, safety, cost and
   operational constraints. Treat domain applicability as contextual.
3. Compare approved requirements to briefs, design, plan, ADRs,
   architecture rules, tests and observed released behaviour. Identify
   unplanned, partially delivered, stale or unsupported claims. Never
   infer implementation or verification merely from a closed roadmap item.
4. Classify each finding: blocker (material contradiction, unsafe or
   untestable required behaviour), major (material gap), minor (improvement)
   or question. Cite paths, requirement IDs and exact conflicting statements.
   Distinguish deterministic findings, observed evidence and agent judgement.
5. Recommend the smallest resolution, owner and relevant skill. Do not
   repair the spec, invent missing decisions, or create delivery items.
   Before a baseline or material tracked handoff, blockers must be resolved
   or explicitly excluded from the approved scope; never waive safety.

## Output

Scope, coverage, findings by severity (ID, evidence, consequence, proposal),
unverified assumptions and one next action. Empty findings are not proof of
complete correctness.
