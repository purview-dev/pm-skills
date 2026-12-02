# ADR-025 Rule files split by when they are read

- Status: accepted
- Date: 2026-12-02
- Category: architecture
- Supersedes: none
- Item: none
- Source: none

## Context

After ADR-023 the shared rules live in one `rules.md` of 33.8 KB. Every PM
skill reads it once per session, so a resume or checkpoint session paid for
the roadmap edit rules and the challenge protocol it never used. The file is
one read, so its size is the session's floor.

## Decision

- `rules.md` holds the shared definitions, Read before deciding, Reference
  legend, and Quick capture.
- `workflow.md` holds the Non-interruption rules, Bounded operations,
  Persistence, Context budget, Asking the user, Communication contract, and
  Mid-workflow detail.
- `edits.md` holds Roadmap order and edits and the Challenge protocol.
- Every skill reads `rules.md` and `workflow.md` once per session; a skill
  reads `edits.md` only from a step that cites it.
- The `## Rule files` index in the managed section lists all three, so the
  validator checks a citation of a moved rule against its file.

## Alternatives

- Keep one file and read only sections: the report still counts the whole
  file, and a step's line range still crosses the unused parts.
- One file per section: too many reads for an edit, which cites several.
- Split `definitions.md` further: every session uses most definitions, so the
  saving is small.

## Consequences

- A resume or checkpoint session drops about 4,800 estimated tokens; a claim
  or review session about 3,600.
- A rule now has one obvious home, and `just validate` fails a citation of a
  moved rule that does not name its file.
- Three files to maintain instead of one; the section's index is the map.
