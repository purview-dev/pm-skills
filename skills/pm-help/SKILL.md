---
name: pm-help
description: Use to explain capabilities, diagnose setup, recommend tools and author skills.
---

# pm-help

**Outcome:** Return sourced, actionable advice or verified skill-authoring artefacts for the selected operation. Advice is read-only.

## Select the operation

Read only the selected procedure. Old names are aliases; resolve paths from its operation directory and apply its guards and Outcome. Do not also run the default mode.

| Mode | When | Procedure | Legacy alias |
| --- | --- | --- | --- |
| `recommend` | Assess Purview package fit | [Operation](references/pm-purview/operation.md) | `pm-purview` |
| `author` | Author or evaluate a skill | [Operation](references/pm-skill/operation.md) | `pm-skill` |

For other requests within this capability, read [Default procedure](references/procedure.md). Do not load it for a selected operation above.
