---
name: pm-docs
description: Use to manage delivery knowledge and docs sites, export planning JSON and validate PM files.
---

# pm-docs

**Outcome:** Demonstrate the requested docs site, valid export or actual PM-format inspection using the selected operation.

## Select the operation

Read only the selected procedure. Old names are aliases; resolve paths from its operation directory and apply its guards and Outcome. Do not also run the default mode.

| Mode | When | Procedure | Legacy alias |
| --- | --- | --- | --- |
| `site` | Plan, maintain or build the docs site | [Operation](references/pm-docs-site/operation.md) | `pm-docs-site` |
| `export` | Write, check or query JSON export | [Operation](references/pm-export/operation.md) | `pm-export` |
| `lint` | Check or fix PM file format | [Operation](references/pm-lint/operation.md) | `pm-lint` |
| `knowledge` | Delivery knowledge portal, traceability and outcome overview | [Operation](references/knowledge/operation.md) | — |

Infer the operation from intent; ask only if a material choice remains. Apply the shared completion contract in `<pm-setup skill>/references/orchestration.md`.
