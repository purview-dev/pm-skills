# pm-execute: default procedure

Read only when selected by the capability router. Relative reference paths resolve from the capability directory.

Before creating or altering a plan, checkpoint, or source, run the physical bundle preflight in install.md; recover missing owners rather than advancing state manually. Then read the owning NOW.md, design, plan, PM rules, repository instructions
and applicable ADRs/principles. Work on the item branch. No source writes
until the item, scope and branch match. Do not delegate unless authorised. Follow `<pm-setup skill>/references/assurance.md` for bounded
context, parallel work and independent reviewers.

1. Start from the first unchecked step. Apply the interaction policy in
   `<pm-setup skill>/references/orchestration.md`; honor manual task
   checkpoints when requested. For each task, inspect the actual
   code, establish a failing regression test when practical, implement the
   smallest correct change, and run targeted checks. Use the project's
   testing conventions; invoke pm-test for test-first or regression evidence
   appropriate to risk; explain any exception. Use pm-delegate only when
   authorised for independent work.
2. Use pm-debug for material or non-obvious failures. Diagnose failures using reproducible evidence and the root cause, not
   random changes. Do not disable tests or weaken acceptance criteria to pass.
3. Record evidence and tick a plan checkbox only after its check succeeds.
   Preserve progress on interruption; use pm-checkpoint pause on request
   or before compaction. Apply shared recovery.md before reporting blockage; never tick an unverified step.
4. If the plan proves inaccurate, update implementation steps within the
   approved scope and record why. For material requirement or design
   changes, stop and use pm-revise; never silently expand the scope.
5. Invoke pm-code-review at material task boundaries and final revision;
   resolve substantive feedback before continuing. Run the relevant full regression, build, lint and acceptance checks
   defined by the project and Done when. Inspect the diff for unintended
   changes, sensitive data, unmet constraints and failure paths. Report exact
   commands, outcomes and checks not run. An unavailable mandatory check is
   a blocker, not a pass.
6. Commit the implementation according to repository policy before collecting
   revision-specific evidence. Run pm-verify as the completion verification substep; if manual acceptance
   is required, follow pm-accept and persist results. Do not proceed on a
   blocking finding. When every Done when and plan step is satisfied, follow repository commit
   policy (no subsequent source changes; if changed, verify again) and
   apply the completion boundary before invoking pm-checkpoint done. Let the configured finish stage
   handle the pull request and landing. Never merge around project policy.
