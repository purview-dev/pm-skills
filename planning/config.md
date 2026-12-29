# PM configuration

Read by every `pm-*` skill. Change behaviour here, not in the skills.

## Location

- PM root: `planning/` in the **main worktree**, which is the first path
  printed by `git worktree list`. Feature worktrees never edit the PM root,
  except the Completion record committed on the item's branch.

## Install

- Rules version: 33

## Handoffs

Native skills implement the delivery lifecycle. Custom handoffs are optional.

| Stage | Skill | Output location |
| --- | --- | --- |
| design | `pm-design` | `docs/specs/` |
| plan | `pm-plan` | `docs/plans/` |
| execute | `pm-execute` | Checkboxes in the plan file |
| execute-fallback | `pm-execute` | Checkboxes in the plan file |
| finish | `pm-ship` (`land`) | Pull request merged and `main` synced, with the completion record |

Run pm-checkpoint (done) after execute verifies every Done when check.
The finish skill lands the completion record with the item.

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

## Interaction

- Mode: hybrid

## Landing

- Host: auto
- Merge: auto
- Merge method: squash
- Fix attempts: 2
- Check timeout: 30 minutes

## Last review

- Date: 2026-11-27
