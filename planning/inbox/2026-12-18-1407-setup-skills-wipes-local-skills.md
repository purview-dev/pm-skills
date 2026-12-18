# just setup-skills deletes local non-pm skills

- Captured: 2026-12-18 14:07
- Source: agent (R-066 execute)
- Kind: bug
- Severity: major
- Affects: scripts/setup-skills.ts
- Context: R-066 execute
- Discuss: no
- Related: R-066
- Brief: none
- Reviewed: never

## Idea

`just setup-skills` clears every entry in `.claude/skills/` and `.agents/skills/` before linking this repository's skills, so untracked local skills there (the project-local Superpowers skills `executing-plans`, `brainstorming`, and others) are deleted with no warning. Remove only the entries it links (`pm-*` and the repo-local skills), or move the others aside and say so.

## Reproduction

With a non-pm skill folder in `.claude/skills/` (for example `executing-plans`), run `just setup-skills`: the folder is gone. Happened during R-066 Task 6 on 2026-12-18; every run.
