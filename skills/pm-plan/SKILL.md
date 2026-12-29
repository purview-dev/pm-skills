---
name: pm-plan
description: Use to break designs into independently verifiable implementation tasks.
---

# pm-plan

**Outcome:** Verify the saved plan maps each task to a concrete output, dependencies and repeatable check, covers Done when and records the checkpoint.

For an adopted delivery index, read scoped design and current reviews; map tasks to PS/AC and artifact IDs, not copied requirements. Include applicable native contract, experience, architecture, security and operational checks.

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Read the PM rules, owning NOW.md, approved spec, relevant ADRs and
engineering principles. Follow **Every plan handoff** in pm-setup rules.md.
Work on the item branch only. Read `<pm-setup skill>/references/assurance.md`; include dependency-ordered
criterion IDs, verification methods and risk-appropriate test cases. For
independent tasks, identify disjoint writable paths and execution order;
use delegation only if authorised.

1. Verify the design resolves blocking decisions and matches Done when.
   Inspect actual paths and supported build/test commands. Do not invent them.
2. Write an item-ID-named plan in the configured output directory. Each
   task has a `### Task N: <title>` heading and `- [ ]` steps. Name affected
   files, acceptance checks, requirement IDs, ADRs and applicable EP IDs.
   Sequence dependencies, tests, implementation, verification and migration
   or rollback when needed. Name test-first steps and applicable fallback
   evidence (pm-test), review boundaries and bounded delegation if useful. Keep small changes to one or two short tasks.
3. For each task, specify observable evidence and a repeatable check.
   Prefer testing behaviour and failure paths over merely asserting files
   changed. Each task has a usable output, prerequisites and verification;
   do not decompose a straightforward task into ceremony. Do not claim external verification you cannot perform.
4. Review the plan against the design and Done when; surface scope drift
   before proceeding. Ask only when unresolved material choices remain.
5. Follow the repository's commit policy. Invoke pm-checkpoint stage
   with the exact plan path and hand off to execute.
