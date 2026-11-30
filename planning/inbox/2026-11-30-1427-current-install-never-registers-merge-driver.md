# Current install never registers merge driver

- Captured: 2026-11-30 14:27
- Source: agent (R-059 design)
- Kind: bug
- Severity: minor
- Affects: skills/pm-setup/SKILL.md
- Context: R-059 design
- Discuss: no
- Related: none
- Brief: none
- Reviewed: never

## Idea

pm-setup Step 4 stops on an `already current` install, so Step 5, item 6 (register the planning.json merge driver and `branch.<PM branch>.mergeOptions`) never runs. An install that reached rules 21 before the driver was added within the 21 prerelease line never gets it. It writes, so R-059 (read-only checks) does not cover it.

## Reproduction

On an install whose Rules version equals the skills version and whose `.gitattributes` lacks `planning.json merge=pm-export`, run pm-setup: it stops after the plan and the driver stays unregistered.
