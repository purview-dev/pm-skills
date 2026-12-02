# ADR-024 Product decisions live in their own file

- Status: accepted
- Date: 2026-12-02
- Category: architecture
- Supersedes: none
- Item: none
- Source: none

## Context

`STRATEGY.md` was 23.8 KB, and its `## Decisions` log was 14.9 KB of that:
63% of the file was history that only `pm-strategy` and `pm-shape` read when
they record a decision. Every PM session counts the whole file, so the log
was paid for by resume, claim, checkpoint, and review sessions that never
used it.

## Decision

- The product decisions log moves to `<PM root>/PRODUCT-DECISIONS.md`, one
  `## Decisions` list, newest first. `pm-strategy` and `pm-shape` append a
  decision there.
- `STRATEGY.md` keeps Current focus, Milestones, Bets, Assumptions and
  risks, and Not doing, in that order.
- `pm-lint` checks the new file (`product-decisions/sections`,
  `product-decisions/decision`, `product-decisions/order`) and no longer
  looks for `## Decisions` in `STRATEGY.md`.
- `pm-export` reads `strategy.decisions` from `PRODUCT-DECISIONS.md`; the
  export's JSON shape and schema are unchanged. An install without the file
  falls back to a `## Decisions` section in `STRATEGY.md`.
- `pm-init` creates the file from its template.

## Alternatives

- Keep the log in `STRATEGY.md` and read only its sections: the report and
  the file stay large, and a partial read still loads the log's line range.
- Move the log to `research/`: it leaves the export and the docs site, which
  is the one place a product decision should stay visible.
- Change the export shape to a top-level `productDecisions`: a schema bump
  for no gained information; the decision list is already `strategy.decisions`.

## Consequences

- `STRATEGY.md` drops to 8.9 KB; a session that reads it saves about 3,700
  estimated tokens.
- A decision that changes strategy now touches two files; `pm-strategy`
  writes both, and `pm-lint` checks both.
- The docs site's Strategy page is unchanged: it still renders
  `strategy.decisions`.
