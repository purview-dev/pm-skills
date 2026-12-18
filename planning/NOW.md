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
- Item: R-066 Landing: pm-ship land on GitHub and Azure DevOps
- Session: feat/r-066-landing-pm-ship-land-on-github-and-azure-devops
- Stage: execute
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Milestone: M7
- Serves: V6
- Owner: agent
- Size: M
- Depends on: none
- Revisits:
- Note: Slice 1 of 10 from pm-shape 2026-12-18. Merges inbox 2026-11-30-1630 (user): config to always push the branch and create the PR instead of asking. Configured in a new `## Landing` section (host, merge `manual | after-checks`, merge method, wait `block | background | pipeline`, fix attempts). Without branch protection, `gh pr merge --auto` does not wait for CI, so watch checks on the client side then merge. Reuses PM sync (ADR-004, ADR-019). A rules change.
- Spec: docs/superpowers/specs/2026-12-18-pm-ship-land-design.md
- Plan: docs/superpowers/plans/2026-12-18-pm-ship-land.md
- Started: 2026-12-18

## Done when

- `skills/pm-ship/` has a `land` mode and `scripts/host.ts`; `bun test skills/pm-ship/` passes, with fake `gh` and `az` commands, for auto-merge (GitHub) or auto-complete (Azure DevOps) set when branch policy allows, checks watched then merged when it does not, a stop at `awaiting review` on a required review, a failed check fixed up to `Fix attempts` then paused, and, after a merge, `sync.ts pull` run and the local branch deleted; the finish row of the Handoffs table in the `pm-init` config template names `pm-ship`; `workflow.md` rule 6 names pm-ship's git and host commands; the README, managed section, `pm-setup` inventory, and `pm-help` tables list it; the installed `always` line is within budget or the budget is raised with the measured number in a `Version N` note; `just verify` passes.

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
