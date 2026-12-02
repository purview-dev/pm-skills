# Domain definitions

Part of the pm-skills rules, installed with `pm-setup`. The definitions only
some `pm-*` skills need; the core definitions stay in `rules.md`.

- **Risk IDs:** `RK-NNN` (at least 3 digits), separate from item IDs. A new ID
  is the highest `RK` number in `RISKS.md` (all three sections), plus 1.
  Never reused.
- **Decisions folder:** `<PM root>/decisions/`, an **Optional file** (missing
  means no ADRs). Holds `README.md` and one file per ADR.
- **ADR IDs:** `ADR-NNN` (at least 3 digits), separate from item and risk IDs.
  A new ID is the highest `ADR` number in the folder plus 1. Never reused: a
  deprecated or superseded ADR keeps its file.
- **Decision split:** product decisions (whether and what) go in
  `STRATEGY.md` `## Decisions` and briefs; technical decisions in ADRs; one
  item's detail in its spec, naming the ADR IDs it writes or follows.
- **Principle IDs:** `EP-NNN` (at least 3 digits), separate from the other
  IDs. A new ID is the highest `EP` number in `## Principles` and
  `## Removed`, plus 1. Never reused. A technology has no ID; its name is
  unique in `## Technology`.
- **Read before deciding:** any session reads the accepted ADR titles in the
  decisions folder before a technical decision, follows them, or supersedes
  one through `pm-adr`.
- **RAG:** a risk's red, amber, or green status, derived from Likelihood and
  Impact scored `low` 1, `medium` 2, `high` 3, by their product: 6 or more is
  `red`, 3 or 4 `amber`, 2 or less `green`. An override sets another value
  and records why in `RAG override`; otherwise `RAG` equals the derived
  value, recomputed when Likelihood or Impact changes. `Status: accepted` and
  `closed` keep their RAG.
- **Revision:** work that was built and is not what the user wanted.
  `pm-revise` records it in the brief's `## Revisions` and the `NOW.md`
  checkpoint while the item is open, or as a new item whose `Revisits` names
  the original once that item is `## Done` in `LOG.md`. A revision never
  reopens a `Done` line, except an **Unmerged completion**.
- **Unmerged completion:** a **Completion record** whose branch is not
  merged. It is reversible: `pm-revise` (`fix-in-place`) removes the `## Done`
  line and restores `NOW.md` at `execute`, and the fix re-runs the finish
  order on the same pull request.
- **Export file:** `<PM root>/planning.json`, written only by `pm-export`
  (with `scripts/export.ts` when Bun is installed), on its own run or as the
  export refresh of a PM commit (`<pm-setup skill>/references/git.md`:
  Committing PM state). It is **derived**: the Markdown is the state and the
  export is a projection. Never hand-edit it or read it as PM state; when
  they disagree, the Markdown is correct. Created on first use, committed
  like any other PM file.
- **Export schema:** `<PM root>/planning.schema.json`, the JSON Schema of the
  **Export file**, refreshed from `pm-export`'s
  `references/planning.schema.json` on every write. `schemaVersion` and the
  schema's const change together.
- **Docs site:** the optional local Astro site `pm-docs-site` builds from the
  `@purview-dev/pm-docs-site` package. It reads the **Export file** only,
  never writes the PM root, and is code, not PM state: the workflow that
  builds it commits its files. A site whose package does not read the
  export's `schemaVersion` fails its build until `pm-docs-site upgrade` runs.
