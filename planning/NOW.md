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
- Item: R-059 pm-setup runs read-only checks on a current install
- Session: feat/r-059-pm-setup-runs-read-only-checks-on-a-current-install
- Stage: plan
- Brief:
- Milestone:
- Serves: V1
- Owner: agent
- Size: S
- Depends on: none
- Revisits:
- Note: From the 2026-11-27 review (inbox 2026-11-26-1130, question, agent, from R-057 execute). pm-setup Step 4 stops after showing the plan when the install is already current, so Step 5 never runs; the read-only Step 5 checks (item 7, the outside ADR folder Note) then never surface on a current install. Decide whether read-only checks belong before the Step 4 stop. Files: `skills/pm-setup/SKILL.md`, `scripts/skill-counts.ts`. A `skills/` change, so `just bump prerelease`. Also from R-006 (inbox 2026-11-26-1541): when both numbers on the output line (`- Skills: <27 of 27 installed`) are wrong, validate prints two identical messages (`skill count 27, expected 26`), so the reader cannot tell the installed count from the total; name which number each message is about ("installed count" or "total"). 2026-11-30: started as is although it serves no milestone and the current focus is M3 Verified lifecycle guards; no open item serves M3, and the 2026-11-27 review set the Next order.
- Spec: docs/superpowers/specs/2026-11-30-r-059-pm-setup-read-only-checks-design.md
- Plan:
- Started: 2026-11-30

## Done when

- on an install whose `Rules version` equals the skills version, `pm-setup` prints the read-only Step 5 checks, including the Note about an ADR folder outside the PM root, before it stops; each skill-count message from `just validate` names the installed count or the total; `just validate` and `just test` pass.

## Checkpoint 2026-11-30 14:30

- Stopped at: design approved; spec committed.
- Next action: write the implementation plan from the spec.
- Start with: docs/superpowers/specs/2026-11-30-r-059-pm-setup-read-only-checks-design.md
- Decisions: read-only checks move to the pm-setup Step 2 inventory and print on a plan `Notes` line in every mode; skill-count messages name `installed` or `total`. Merge-driver gap on a current install parked (inbox 2026-11-30-1427), not in scope.
- Context: `scripts/validate.ts:96` pins the `**Outside ADR folder (read-only).**` label.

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
