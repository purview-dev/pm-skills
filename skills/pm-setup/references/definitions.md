# Domain definitions

Part of the pm-skills rules, installed with `pm-setup`. The definitions only
some `pm-*` skills need; the rest are in `rules.md`.

- **Risk IDs:** `RK-NNN` (at least 3 digits), separate from item IDs. A new
  ID is the highest `RK` number in `RISKS.md` (all three sections), plus 1.
  IDs are never reused.
- **Decisions folder:** `<PM root>/decisions/`, an **Optional file** (a
  missing folder means no ADRs). Holds `README.md` and one file per ADR.
- **ADR IDs:** `ADR-NNN` (at least 3 digits), separate from item and risk
  IDs. A new ID is the highest `ADR` number in the folder plus 1. Never
  reused: a deprecated or superseded ADR keeps its file.
- **Decision split:** product decisions (whether and what) go in
  `STRATEGY.md` `## Decisions` and briefs; technical decisions in ADRs; one
  item's detail in its spec, which names the ADR IDs it writes or follows.
- **Principle IDs:** `EP-NNN` (at least 3 digits), separate from the other
  IDs. A new ID is the highest `EP` number in `## Principles` and
  `## Removed`, plus 1. IDs are never reused. A technology has no ID; its
  name is unique in `## Technology`.
- **RAG:** a risk's red, amber, or green status. It is derived from
  Likelihood and Impact, scored `low` 1, `medium` 2, `high` 3, by their
  product: 6 or more is `red`, 3 or 4 is `amber`, 2 or less is `green`. An
  override sets another value and records why in `RAG override`; without
  one, `RAG` always equals the derived value, and `pm-risk` recomputes it
  whenever Likelihood or Impact changes. `Status: accepted` and `closed` keep
  their RAG for the record.
- **Revision:** work that was built and is not what the user wanted.
  `pm-revise` records it in the brief's `## Revisions` and the `NOW.md`
- **Unmerged completion:** a **Completion record** whose branch has not been
  merged. It is reversible: `pm-revise` (`fix-in-place`) removes the
  `## Done` line and restores `NOW.md` at `execute`, and the fix re-runs the
  finish order on the same pull request.
  checkpoint while the item is open, or as a new roadmap item whose
  `Revisits` names the original once that item is in `## Done` in
  `LOG.md`. A revision never reopens a `Done` line, except an **Unmerged
  completion**, whose line is removed so the same pull request can finish.
- **Export file:** `<PM root>/planning.json`, written only by `pm-export`
  (with its script, `scripts/export.ts`, when Bun is installed), either
  when it runs or as the export refresh of a PM commit
  (`<pm-setup skill>/references/commit.md`: Committing PM state). It is **derived**: the Markdown files are the
  state, and the export is a projection for other tools. Never hand-edit it
  and never read it as PM state; when the two disagree, the Markdown is
  correct. It is created on first use and committed like any other PM file.
- **Export schema:** `<PM root>/planning.schema.json`, the JSON Schema of
  the **Export file**, refreshed from `pm-export`'s
  `references/planning.schema.json` on every write. `schemaVersion` in the
  export and the schema's const change together when the format changes.
- **Docs site:** the optional local Astro site that `pm-docs-site` builds
  from the `@purview-dev/pm-docs-site` package. It reads the **Export
  file** only, never writes the PM root, and is code, not PM state: its
  files are committed by the workflow that builds them. A site whose
  package does not read the export's `schemaVersion` fails its build until
  `pm-docs-site upgrade` runs.
