# PM configuration

Read by every `pm-*` skill. Change behaviour here, not in the skills.

## Location

- PM root: `planning/` in the **main worktree**, which is the first path
  printed by `git worktree list`. Feature worktrees never edit the PM root,
  except the Completion record committed on the item's branch.

## Install

- Rules version: 24

## Handoffs

The skills invoke these by name. To swap frameworks, change this table only.

| Stage | Skill | Output location |
| --- | --- | --- |
| design | `superpowers:brainstorming` | `docs/superpowers/specs/` |
| plan | `superpowers:writing-plans` | `docs/superpowers/plans/` |
| execute | `superpowers:subagent-driven-development` | Checkboxes in the plan file |
| execute-fallback | `superpowers:executing-plans` | Checkboxes in the plan file |
| finish | `pm-ship` (`land`) | Pull request merged and `main` synced, with the completion record |

The finish step includes the Completion record: run `pm-checkpoint` (`done`)
at the end of `execute`, then `pm-ship` pushes the branch and opens the pull
request. When the execute skill offers its own finish (for example
`superpowers:finishing-a-development-branch`), run those two instead.

<!-- Verify the specs path against your installed brainstorming skill. -->

## Limits

- Max items in Next: 5
- Review cadence: 7 days
- Inbox size that triggers a review prompt: 10
- Blocked item is stale after: 14 days
- Board shows items done in the last: 14 days
- Branch name pattern: `feat/<id>-<slug>` (example: `feat/r-007-tenant-billing`)

## Commits

- PM state commit: always
- PM branch: main
- Export on commit: targeted

## Landing

- Host: auto
- Merge: auto
- Merge method: squash
- Fix attempts: 2
- Check timeout: 30 minutes

## Last review

- Date: 2026-11-27
