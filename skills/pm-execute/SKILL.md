---
name: pm-execute
description: Use at the execute stage of an active delivery item to implement its plan, verify each task, and prepare checkpoint completion.
---

# pm-execute

Read the owning NOW.md, design, plan, PM rules, repository instructions
and applicable ADRs/principles. Work on the item branch. No source writes
until the item, scope and branch match. Do not delegate unless authorised.

1. Start from the first unchecked step. For each task, inspect the actual
   code, establish a failing regression test when practical, implement the
   smallest correct change, and run targeted checks. Use the project's
   testing conventions; explain when a test-first approach is inappropriate.
2. Diagnose failures using reproducible evidence and the root cause, not
   random changes. Do not disable tests or weaken acceptance criteria to pass.
3. Record evidence and tick a plan checkbox only after its check succeeds.
   Preserve progress on interruption; use pm-checkpoint pause on request
   or before compaction. Report blockage rather than ticking an unverified step.
4. If the plan proves inaccurate, update implementation steps within the
   approved scope and record why. For material requirement or design
   changes, stop and use pm-revise; never silently expand the scope.
5. Run the relevant full regression, build, lint and acceptance checks
   defined by the project and Done when. Inspect the diff for unintended
   changes, sensitive data, unmet constraints and failure paths. Report exact
   commands, outcomes and checks not run. An unavailable mandatory check is
   a blocker, not a pass.
6. When every Done when and plan step is satisfied, follow repository commit
   policy and invoke pm-checkpoint done. Let the configured finish stage
   handle the pull request and landing. Never merge around project policy.
