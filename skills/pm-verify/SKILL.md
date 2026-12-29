---
name: pm-verify
description: Use to verify implementation, tests, review and acceptance evidence.
---

# pm-verify

**Outcome:** Record observed checks, revision, review, criteria and applicable receipt; any mandatory failed/unrun check prevents verified completion.

## Select the operation

Read only the selected procedure. Old names are aliases; resolve paths from its operation directory and apply its guards and Outcome. Do not also run the default mode.

| Mode | When | Procedure | Legacy alias |
| --- | --- | --- | --- |
| `accept` | Record manual acceptance | [Operation](references/pm-accept/operation.md) | `pm-accept` |
| `review` | Review code and feedback | [Operation](references/pm-code-review/operation.md) | `pm-code-review` |
| `test` | Run risk-based tests | [Operation](references/pm-test/operation.md) | `pm-test` |

For other requests within this capability, read [Default procedure](references/procedure.md). Do not load it for a selected operation above.
