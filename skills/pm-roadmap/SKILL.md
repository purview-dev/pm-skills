---
name: pm-roadmap
description: Use to manage roadmap, board, items, inbox, bugs and backlog review.
---

# pm-roadmap

**Outcome:** Render actual milestone progress and open items; for edits, verify persisted position, fields and commit outcome.

## Select the operation

Read only the selected procedure. Old names are aliases; resolve paths from its operation directory and apply its guards and Outcome. Do not also run the default mode.

| Mode | When | Procedure | Legacy alias |
| --- | --- | --- | --- |
| `board` | View or edit the board | [Operation](references/pm-board/operation.md) | `pm-board` |
| `bug` | Log, reproduce or route a defect | [Operation](references/pm-bug/operation.md) | `pm-bug` |
| `item` | Edit or complete an individual item | [Operation](references/pm-item/operation.md) | `pm-item` |
| `capture` | Capture an idea without interruption | [Operation](references/pm-park/operation.md) | `pm-park` |
| `review` | Triage backlog and review priorities | [Operation](references/pm-review/operation.md) | `pm-review` |

For other requests within this capability, read [Default procedure](references/procedure.md). Do not load it for a selected operation above.
