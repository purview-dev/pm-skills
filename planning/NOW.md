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
- Item: R-047 Core rules file and a 15 KB managed section
- Session: feat/r-047-core-rules-file-and-a-15-kb-managed-section
- Stage: execute
- Brief: planning/briefs/2026-11-22-agent-context-tidy.md
- Milestone: M6
- Serves: V2
- Owner: agent
- Size: M
- Depends on: R-046
- Revisits:
- Note: Slice 3 of 5 from pm-shape 2026-11-24. A rules change. From the 2026-12-01 strategy (bug, inbox 2026-11-27-1631, severity minor, from R-016 execute): Non-interruption rule 4 says to ask `<skill> is at <step>. When should pm-shape run?` when the user names `pm-shape` mid-workflow, while the `pm-shape` Guard and rule 5 say to park the idea with `pm-park` and reply in one line; make rule 4 name the `pm-shape` exception (rule 5 wins), or change the Guard to ask the rule-4 question. Reproduction: start a plan with `executing-plans`, then type `/pm-shape more pies`; every run. Evidence: `planning/research/2026-11-27-m3-rehearsal.md`, Probe V3b.
- Spec: docs/superpowers/specs/2026-12-02-r-047-core-rules-file-design.md
- Plan: docs/superpowers/plans/2026-12-02-r-047-core-rules-file.md
- Started: 2026-12-01

## Done when

- the managed section is 15,000 characters or less and holds the skill table, the Non-interruption rules, Read before deciding, and a pointer index; `skills/pm-setup/references/rules.md` holds the remaining shared rules and each PM skill reads it once per session; `just validate` fails above 15,000 characters; `pm-help` diagnose reports a missing reference file.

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
