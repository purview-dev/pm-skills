---
name: pm-design
description: Use at the design stage of a claimed delivery item or when its approved scope needs a feature-level implementation design.
---

# pm-design

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Read the PM rules and workflow, owning NOW.md, brief, Done when, relevant
product requirements, engineering principles and ADRs. Follow **Every
design handoff** in pm-setup's rules.md. Respect the item branch and
existing user changes. No unrelated work. Read `<pm-setup skill>/references/assurance.md` and select
depth according to risk. Run pm-analyse on material or unresolved scope.

1. Inspect applicable code, contracts, tests and constraints. Identify
   affected behaviour, interfaces, data, migrations, accessibility, security,
   failure paths and rollout only where relevant.
2. For a small, understood change, write a lean design in a few paragraphs.
   For material uncertainty, compare viable options and trade-offs; ask
   only decisions that affect requirements, cost, risks or architecture.
   Record material technical decisions through pm-adr; retain their IDs.
3. Write the implementation spec in the configured output directory on
   the item branch, named with the item ID. Include scope and non-goals,
   linked product requirements, behaviour, impacted components, acceptance
   checks, risks and unresolved questions. Never modify product requirements
   merely to fit the implementation; request pm-specify revise if necessary.
4. Verify it covers Done when. Get explicit approval when behaviour or
   material design decisions are unsettled; an already approved small scope
   needs no repetitive permission. Do not change code at this stage.
5. Follow the repository's commit policy for the spec. Invoke
   pm-checkpoint stage with the exact spec path and hand off to plan.
