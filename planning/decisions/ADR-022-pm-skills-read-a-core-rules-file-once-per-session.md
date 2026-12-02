# ADR-022 PM skills read a core rules file once per session

- Status: superseded by ADR-023
- Date: 2026-12-02
- Category: architecture
- Supersedes: none
- Item: R-047
- Source: none

## Context

After ADR-020 the managed section is 38,188 characters and loads in every agent session. M6 Lean agent context targets 15,000 characters. The parts every session needs (the skill table, the Non-interruption rules, Read before deciding, and the `## Rule files` index) already fill about 14,750. Spec: `docs/superpowers/specs/2026-12-02-r-047-core-rules-file-design.md`.

## Decision

- Every shared rule except the skill table, the Non-interruption rules, and Read before deciding moves to `skills/pm-setup/references/rules.md`. Every PM skill reads it once per session, before its first step.
- Quick writes (`pm-park` and `pm-risk` capture, `pm-adr` `new`, `supersede`, `accept`, `pm-checkpoint` `stage`, `push`, `pop`) and `pm-help` explain mode read only the `rules.md` sections they cite, by heading.
- The Non-interruption rules keep each rule's number and core sentence in the section; detail that one skill or mechanism needs moves to `rules.md` (`Mid-workflow detail`) or `git.md` (`PM git commands`).
- `scripts/validate.ts` fails when the section is over 15,000 characters.

## Alternatives

- One file per topic: smaller reads, but most skills cite four or five topics, so a PM session reads more files.
- Drop the skill table's `When it may run` column instead of trimming the Non-interruption rules: loses the at-a-glance gate for each skill.
- Move verbatim with no trim: about 250 characters of headroom, so the next rules change fails validate.

## Consequences

- Sessions with no PM work save about 6,300 more tokens than after ADR-020.
- A PM session reads about 26,000 characters of `rules.md` once; its total cost is about the same as before.
- Captures stay fast because they read only the sections they cite.
- Workflow skills no longer see the Challenge protocol, Asking the user, or the Communication contract unless a PM skill ran first; those never applied to them.
