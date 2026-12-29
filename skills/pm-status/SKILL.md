---
name: pm-status
description: Use to read current status, ordered queue and landing state.
---

# pm-status

**Outcome:** Report verified current state and next action; only continue an item when explicitly authorised.

## Select the operation

Read only the selected procedure. Old names are aliases; resolve paths from its operation directory and apply its guards and Outcome. Do not also run the default mode.

| Mode | When | Procedure | Legacy alias |
| --- | --- | --- | --- |
| `queue` | Show the ordered queue and landing state | [Operation](references/pm-up-next/operation.md) | `pm-up-next` |

For other requests within this capability, read [Default procedure](references/procedure.md). Do not load it for a selected operation above.
