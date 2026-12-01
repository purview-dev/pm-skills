# Now

<!--
Edited only by pm-* skills. PM state lives in the main worktree; a completion
record may be written in the worktree that holds the item's branch.
Fields are fixed. When idle, every field except Status is empty.
Status: idle | active
Stage: design | plan | execute | finish
Session: <branch> (worktree <path>, optional)
Brief: optional; the item's brief, if it has one
Milestone: optional; the item's milestone while it is active
-->

- Status: active
- Item: R-051 PM sync review minors
- Session: feat/r-051-pm-sync-review-minors
- Stage: execute
- Brief:
- Milestone:
- Serves: V2
- Owner: agent
- Size: S
- Depends on: none
- Revisits:
- Note: From the 2026-11-25 review (inbox 2026-11-22-1933, R-044 execute). Deferred minors from the R-044 final review. (1) `release` reports a pure fast-forward of the PM branch as "Moved 0 PM commits". (2) The carry commit does not consult `PM state commit: ask | never`, and a carry onto a PM branch that is not checked out leaves `planning.json` stale (reported in its line). (3) No test for a detached HEAD or `core.autocrlf=true`. (4) Remote names containing `/` are split wrongly in `options()`, and a PM branch that exists only on the remote makes `rev-list` throw (fails safe). (5) Existing behaviour, not R-044: PM commits made on a pending pull request's branch after its last push are never delivered if the pull request merges without another push. 2026-12-01: Started as is: it serves no milestone, and the current focus M3 Verified lifecycle guards has no open items (R-016 done); it is the only item in Next.
- Spec: docs/superpowers/specs/2026-12-01-pm-sync-review-minors-design.md
- Plan: docs/superpowers/plans/2026-12-01-pm-sync-review-minors.md
- Started: 2026-12-01

## Done when

- each of the five findings in this Note is fixed or has a one-line won't-fix reason in the item's plan, `skills/pm-next/scripts/sync.test.ts` covers a detached HEAD, `core.autocrlf=true`, and a remote name containing `/`, and `just test` passes.

## Checkpoint

<!--
Active example:

- Status: active
- Item: R-007 Tenant billing
- Session: feat/r-007-tenant-billing (worktree ../saas-r-007)
- Stage: execute
- Brief: planning/briefs/R-007-tenant-billing.md
- Milestone: M1
- Spec: docs/superpowers/specs/<file>.md
- Plan: docs/superpowers/plans/<file>.md
- Started: 2026-10-29

## Done when

- <observable check>

## Checkpoint 2026-10-29 14:55

- Stopped at: <last completed step>
- Next action: <one action>
- Start with: <exact command or file path>
- Decisions: <decisions made since the last checkpoint, with reasons | none>
- Context: <facts the next session needs that are not in the spec or plan | none>
- Open question: <only if blocking>
-->
