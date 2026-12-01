# ADR-020 Managed section points to pm-setup reference files

- Status: proposed
- Date: 2026-12-01
- Category: architecture
- Supersedes: none
- Item: R-046
- Source: none

## Context

The managed section in `AGENTS.md` is 75,939 characters (about 19,000 tokens). It loads in every agent session, including sessions that do no PM work, and it grows with each rules version. M6 Lean agent context targets 15 KB. Spec: `docs/superpowers/specs/2026-12-01-r-046-rules-move-to-references-design.md`.

## Decision

- Rules that only some skills need, at some steps, move verbatim into `skills/pm-setup/references/`: `upgrade.md`, `formats.md`, `git.md`, and `rules.md`.
- The section keeps a `## Rule files` index that maps each file to the terms it holds. That index is the only term-to-file map.
- Explicit citations take the form `(<pm-setup skill>/references/<file>: <Term>)`. In-line bold uses of a term stay as they are.
- `scripts/validate.ts` fails when a cited file is missing, or when a moved term is cited in the old form.

## Alternatives

- One stub line per moved term in Shared definitions: each term stays findable where it is today, but the stubs cost about 1,500 more characters.
- No pointers in the section: the smallest option, but `AGENTS.md` alone no longer shows that the rules exist.

## Consequences

- Sessions with no PM work save about 9,000 tokens.
- A skill reads one more file at the step that cites it.
- A copied install without the reference files is broken. The index tells the agent to run `pm-setup`.
- The context report counts the cited files through `followReferences`.
