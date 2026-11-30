# ADR-018 Engineering import copies ADRs through pm-adr

- Status: accepted
- Date: 2026-11-30
- Category: architecture
- Supersedes: none
- Item: R-061
- Source: none

## Context

`pm-engineering import <path>` copies technology and principles from another repository that uses pm-skills (brief `planning/briefs/2026-11-30-engineering-constitution.md`). `ENGINEERING.md` holds the broad strokes and its ADRs hold the detailed rules, so the two must arrive together and stay linked (ADR-009). ADR-001 makes `pm-adr` the only ADR writer, and `pm-adr import` copies only a whole folder. Copied text names the source repository's IDs (`See ADR-004` in a `Rule`, ADR bodies citing each other), which mean other decisions after renumbering. Spec: `docs/superpowers/specs/2026-11-30-pm-engineering-import-design.md`.

## Decision

`pm-engineering import` collects the ADRs the chosen entries name (in `Decision` and in their text) and each one's `Supersedes` chain, and hands that file list to `pm-adr import`, which gains a file-list input and an ID map. Every copied text (entry fields and ADR bodies) has its `ADR-NNN` and `EP-NNN` mentions rewritten: an imported ID becomes its new ID, any other becomes `<source repo name> ADR-NNN` (or `R-NNN`, `RK-NNN`, `EP-NNN`). Both skills stay prose, with no script (ADR-013).

## Alternatives

- `pm-engineering` copies the ADR files itself: one skill, but a second ADR writer, which breaks ADR-001.
- A Bun script that parses, renumbers, and rewrites: deterministic and testable, but a script and tests to keep, which ADR-013 declined for principles.
- Copy text verbatim and list stale mentions: no rewriting, but every `See ADR-NNN` points at the wrong local decision until fixed by hand.
- Do nothing: entries re-entered with `pm-engineering add`, ADRs linked by hand.

Strongest argument against the choice: rewriting IDs by hand in prose can miss a mention; the output lists every rewrite so the user can check them.

## Consequences

- `pm-adr import` has two inputs: a folder (unchanged) and a file list with an ID map (used by `pm-engineering import`).
- Imported ADRs keep their source `Status`; their `Item` is `none` and `Source` names the original path.
- An ADR already imported (a local ADR whose `Source` resolves to the same file) is reused, not copied again, so a second import run does not duplicate it.
- Each named ADR's whole chain (`Supersedes` back, `superseded by` forward) is imported, so every link has both ends and `adr/links` passes; a reused local ADR that a newly imported one supersedes gets `Status: superseded by <new ID>`.
