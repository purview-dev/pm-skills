---
name: pm-session
description: Use to claim, checkpoint, pause, resume and reconcile delivery sessions.
---

# pm-session

**Outcome:** Persist and verify the requested session transition, ownership, checkpoint or sourced read-only position.

## Select the operation

Read only the selected procedure. Old names are aliases; resolve paths from its operation directory and apply its guards and Outcome. Do not also run the default mode.

| Mode | When | Procedure | Legacy alias |
| --- | --- | --- | --- |
| `checkpoint` | Save, suspend, rewind or close a checkpoint | [Operation](references/pm-checkpoint/operation.md) | `pm-checkpoint` |
| `claim` | Claim the next or selected item | [Operation](references/pm-next/operation.md) | `pm-next` |
| `pause` | Persist a pause | [Operation](references/pm-pause/operation.md) | `pm-pause` |
| `rejoin` | Reconcile persisted state and Git | [Operation](references/pm-rejoin/operation.md) | `pm-rejoin` |
| `resume` | Resume persisted work | [Operation](references/pm-resume/operation.md) | `pm-resume` |

Infer the operation from intent; ask only if a material choice remains. Apply the shared completion contract in `<pm-setup skill>/references/orchestration.md`.
