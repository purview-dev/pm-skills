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
- Item: R-061 pm-engineering import from another pm-skills repo
- Session: feat/r-061-pm-engineering-import-from-another-pm-skills-repo
- Stage: execute
- Brief: planning/briefs/2026-11-30-engineering-constitution.md
- Milestone:
- Serves: V5
- Owner: agent
- Size: M
- Depends on: none
- Revisits:
- Note: The "engineering constitution" (user, 2026-11-30). `ENGINEERING.md` is the broad strokes of how to deliver; ADRs hold the detailed rules, and the two stay in sync. Extend `pm-adr import` to take a file list and call it for each chosen entry's `Decision` and its supersedes chain. Files: `skills/pm-engineering/SKILL.md`, `skills/pm-adr/SKILL.md`, `skills/pm-help/SKILL.md`. A `skills/` change, so a rules bump. Not in scope: current-repo inference and new-repo interview (Not doing, R-035).
- Spec: docs/superpowers/specs/2026-11-30-pm-engineering-import-design.md
- Plan: docs/superpowers/plans/2026-11-30-pm-engineering-import.md
- Started: 2026-11-30

## Done when

- `pm-engineering import <path>` against a scratch repository whose `planning/ENGINEERING.md` has 2 technologies and 2 principles, one naming an ADR that supersedes another, writes a lint-clean `ENGINEERING.md` here with the chosen entries, each `Source` naming the source file and entry.
- The two ADRs arrive with new IDs, `Source` naming their original paths, the supersedes pair agreeing, and the entry's `Decision` naming the new current ID.
- An entry already present here is listed as skipped, and an existing `ENGINEERING.md` keeps its content and passes `pm-lint check`.
- A source with no `ENGINEERING.md` is refused with one line.
- `just validate` and `just test` pass, and `pm-help`'s skill guide row for `pm-engineering` names `import`.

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
