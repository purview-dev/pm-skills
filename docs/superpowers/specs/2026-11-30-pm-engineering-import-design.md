# pm-engineering import design (R-061)

- Item: R-061 pm-engineering import from another pm-skills repo
- Serves: V5
- Brief: `planning/briefs/2026-11-30-engineering-constitution.md`
- ADRs: ADR-018 Engineering import copies ADRs through pm-adr (proposed, written by this design); follows ADR-001 ADRs live in the PM root (accepted), ADR-009 Engineering file records state, ADRs reasons (accepted), ADR-013 Principles are matched and checked in prose (accepted)

## Intent

A developer setting up pm-skills in a repository already has their engineering "constitution" in another local repository that uses pm-skills. In that model, `ENGINEERING.md` is the broad strokes of *how* work is delivered ("Work is proved through automated testing, using TUnit. See ADR-004."), and the ADRs hold the detailed rules. `pm-engineering import <path>` copies the chosen entries and the ADRs behind them in one run, linked, so the new repository starts from that constitution instead of an empty file.

## Goals, non-goals, anti-goals

- Goal: one run writes a lint-clean `ENGINEERING.md` with the chosen entries, each `Source` naming the source entry, and their ADRs with new IDs and correct links.
- Non-goals: inferring entries from the current repository's code or manifests, and interviewing for a new repository (both stay in `STRATEGY.md` Not doing, after R-035 was dropped); a source without `ENGINEERING.md`; importing a whole decisions folder (that is `pm-adr import <folder>`).
- Anti-goals: an entry whose `Decision` or text names an ADR ID that now means a different local decision; a second ADR writer besides `pm-adr` (ADR-001); a separate constitution file (ADR-009); losing an entry already in this repository.

## Approaches

| Approach | Trade-off | Outcome |
| --- | --- | --- |
| `pm-engineering import` in prose, handing a file list and ID map to an extended `pm-adr import` | Reuses `pm-adr import`'s mapping rules and keeps one ADR writer; rewriting IDs in prose can miss a mention, so the output lists every rewrite | Chosen (agent, user handed over the how, 2026-11-30); ADR-018 |
| `pm-engineering` copies ADR files itself | One skill to change, but a second ADR writer | Rejected: breaks ADR-001 |
| A Bun script that parses, renumbers, and rewrites, with tests | Deterministic, but a script and tests to keep | Rejected: ADR-013 declined a script for the same kind of work |

## Decided with the user

- Source: another local repository that uses pm-skills only; refuse one without `ENGINEERING.md` (brief, 2026-11-30).
- Entry point: a `pm-engineering` mode, `import <path>`.
- Entries are chosen through multi-select, then only the fields that do not fit here are asked.
- ADRs and `ENGINEERING.md` stay in sync: the ADRs a chosen entry names come with it, with their `Supersedes` chains, under new IDs.
- This repository's existing `ENGINEERING.md` is brought to the current format with its content kept; a source entry that matches one here is skipped and listed.
- ID mentions in copied text are rewritten (user, "write", 2026-11-30): imported IDs become their new IDs, others become `<source repo name> ADR-NNN`.

## Design

### pm-engineering `import <path>`

Mode table row: `import <path>` | "import the engineering from ../api", "copy our principles from ../web" | Copy chosen technology, principles, and their ADRs from another pm-skills repository.

Guard additions:

- During a workflow, `import` applies Non-interruption rule 4 and stops (as `pm-adr import`).
- `<path>` must be a directory other than this repository's root. Its PM root is the `PM state directory` in its `AGENTS.md` or `CLAUDE.md`, else `planning/`. When `<path>/<its PM root>/ENGINEERING.md` is missing, reply `<path> has no <its PM root>ENGINEERING.md; import needs a repository that uses pm-engineering.` and stop.
- Read only the source's `ENGINEERING.md` and the ADR files it needs from its decisions folder. Never read config or env files (existing guard).

Steps (a new step between `remove` and `view`, keeping the commit step last):

1. **Bring this file to the current format.** When `<PM root>/ENGINEERING.md` exists, run `bun <pm-docs skill>/references/pm-lint/scripts/lint.ts fix <PM root>/ENGINEERING.md --root .` when Bun is installed. If an `engineering/*` error remains, stop and list the findings, with `pm-engineering change` as the fix (content is never guessed). When the file is missing, create it from the template (existing guard).
2. **Read the source.** Parse every `### <Name>` under `## Technology` and `### EP-NNN <Title>` under `## Principles`; ignore `## Removed`. An entry missing a field takes the field into the fit questions in step 4.
3. **Choose entries.** Mark a source technology as **skipped** when its name matches one here, ignoring case; mark a principle as skipped when its `Rule` matches one here, ignoring case and whitespace, or its title does. Print the source entries as a table (name or `EP-NNN <title>`, `Decision`, skipped or not). Ask one choice question: `Import <n> entries from <repo name>?` with `Import all <n> (recommended)`, `Choose entries`, and `Cancel`. On `Choose entries`, ask multi-select questions with 4 entries each, up to 4 questions per prompt (the question tool caps each question at 4 options), until every entry has been offered.
4. **Fit questions.** For each chosen entry, check the fields that may not fit here, and ask only about those, up to 4 per prompt, drafting values:
   - `Applies to`: a glob that matches no path in this repository. Options: `Keep <glob>`, a drafted glob from this layout, `Applies to: all`.
   - `Check`: a command whose program is not installed (`command -v` / `Get-Command`) or whose `just` recipe or package script is missing here. Options: `Keep the command`, `Check: review`, a drafted command.
   - A missing required field: draft from the entry's other fields.
5. **Collect the ADRs.** For each chosen entry, take the `Decision` ADR and every `ADR-NNN` its `Reason` or `Rule` names. For each, walk its whole chain in the source: `Supersedes` back to the first ADR, and `superseded by` forward to the current one, adding each to the list, so every link an imported ADR carries has both ends imported and `adr/links` passes (agent's call). Stop with the source finding when a chain loops or a link has no file. The Decision check runs against the source chain, not the local folder (agent's call): a `Decision` that is superseded in the source maps to the chain's current ADR, and one whose chain ends in `deprecated` is written as `Decision: none` with the ADRs still imported; both are listed in the confirm summary. Remove from the list any ADR already here: a local ADR whose `Source` resolves to the same absolute file as the source ADR (both paths resolved before comparing, so `../api` and `P:/code/api` match); it maps to that local ID (agent's call). When an imported ADR supersedes such a reused local ADR, the local one gets `Status: superseded by <new ID>`, the one change `pm-adr` `supersede` makes to an old ADR, and the confirm summary lists it (agent's call).
6. **Build the ID map.** New ADR IDs (Shared definitions: ADR IDs) in the source's numeric order, and new EP IDs (Principle IDs) in the source's order. Every other ID a copied text names maps to `<repo name> <ID>` (`<repo name>` is the last folder name of `<path>`), including `R-NNN` and `RK-NNN`.
7. **Confirm.** Print the summary: entries to write, skipped entries, ADRs to import (`<source ID> -> <new ID> <title> (<status>)`), and each ID rewrite in entry text. Ask `Write <n> entries and <m> ADRs?` with `Write them (recommended)` and `Cancel`.
8. **Write the ADRs** by applying `pm-adr` `import` with the file list and the ID map (below). Then write the entries: technology in alphabetical order, principles appended by new ID, each field copied with the fit answers applied and ID mentions rewritten by the map; `Decision` is the mapped ID; `Source: <path>/<its PM root>ENGINEERING.md (<Name | EP-NNN>)`, with `<path>` written relative to this repository's root with `/` separators when it shares a drive, else absolute (agent's call); `Added` is today. Imported ADRs' `Source` uses the same form.
9. **Commit** (existing step), with the message `docs(pm): import engineering from <repo name>`.

Output (import), added to the skill's templates:

```markdown
## Engineering imported from <repo name>

- Written: <n> technologies, <n> principles; skipped: <n> (<names>)
- ADRs: <n> imported (<source ID> -> <new ID>, ...); <n> reused
- ID rewrites: <n> (<old> -> <new> in <entry or ADR>, ...)
- PM state: <commit result>

## Do this next

1. Run pm-engineering view to check the imported entries.
   - Start with: pm-engineering view
   - Done when: every imported entry shows its Decision and Source
```

### pm-adr `import` with a file list

- The mode row becomes `import <folder | files>`; the `When` cell adds "`pm-engineering import` hands it the ADRs its entries name".
- Step 9 takes either a folder (unchanged) or a list of files with an ID map from the caller. With a list, it skips its own confirmation question (the caller confirmed), uses the caller's IDs, and copies only the listed files.
- With an ID map, the body and header text have each `ADR-NNN`, `EP-NNN`, `R-NNN`, and `RK-NNN` mention rewritten by the map; a `Supersedes` link to a source ADR not in the list is `none` and the original line is kept in `## Context` (a folder import or a hand-made list can still hit this; `pm-engineering import` walks whole chains, so it does not). A `superseded by` link to an ADR not in the list is refused: the caller must include it, because `superseded by none` is not a valid status. When called by `pm-engineering import`, it also skips its own commit and output; the caller commits once. `Status` keeps the source status; `Item: none`; `Source: <the original path>` (unchanged rules). The folder import without a map is unchanged.

### Other files

- `skills/pm-help/SKILL.md`: the `pm-engineering` row adds `import` ("import the engineering from ../api"); the `pm-adr` row is unchanged.
- `README.md`, the managed-section table in `skills/pm-setup/references/AGENTS-section.md` (and its installed copy in `AGENTS.md`): the `pm-engineering` purpose names import ("Show, add, change, remove, or import ...").
- Upgrade notes: one more `Version 21 also` paragraph: `pm-engineering import <path>` copies another pm-skills repository's technology, principles, and their ADRs. No setting is added.
- Version: `just bump prerelease` (`21.0.0-pre.16` is tagged; a `skills/` change on the unreleased rules 21 line).
- Docs site: nothing. No PM state, file format, or setting is added; imported ADRs appear in the existing Decisions view, and `ENGINEERING.md` is not exported (R-037 dropped).
- `pm-lint`: no rule changes; the file format is unchanged.

## Verification

- Rehearsal in a scratch repository pair under the system temp folder: source `planning/ENGINEERING.md` with 2 technologies and 2 principles, one principle whose `Decision` is an ADR that supersedes another and whose `Rule` says `See ADR-002`; target with one matching technology already present. Run `pm-engineering import <source>` and check each `Done when` line in `planning/NOW.md`, including the refusal against a source with no `ENGINEERING.md`.
- `bun skills/pm-docs/references/pm-lint/scripts/lint.ts check planning --root <target>` is clean.
- `just validate` and `just test` pass.

## Left to the builder

- Exact wording of refusal lines and table columns, within the templates above.
- Where in `pm-engineering`'s Steps the new step sits, keeping `Commit` last.
