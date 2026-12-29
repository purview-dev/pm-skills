# pm-engineering import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Add `pm-engineering import <path>`, which copies chosen technology, principles, and their ADRs from another pm-skills repository, linked, through an extended `pm-adr import`.

**Architecture:** Prose skill changes only, no script (ADR-013). `pm-adr import` gains a file-list input with an ID map (ADR-018), so `pm-adr` stays the only ADR writer (ADR-001). `pm-engineering` gains the `import` mode that selects entries, collects ADR chains, builds the ID map, and writes `ENGINEERING.md` (ADR-009).

**Tech Stack:** Markdown SKILL.md files, Bun scripts (`scripts/validate.ts`, `pm-lint`), `markdownlint-cli2`, `just`.

**Spec:** `docs/superpowers/specs/2026-11-30-pm-engineering-import-design.md`

## Global Constraints

- Item: R-061 pm-engineering import from another pm-skills repo; branch `feat/r-061-pm-engineering-import-from-another-pm-skills-repo` (checked out; do not create another).
- No script, no new `pm-lint` rule, no file-format change, no docs-site change (spec, Other files).
- `pm-adr` is the only ADR writer (ADR-001); `ENGINEERING.md` is written only by `pm-engineering` (ADR-009).
- Commit message for the import run: `docs(pm): import engineering from <repo name>`.
- Version: `just bump prerelease` (`21.0.0-pre.16` is tagged; stays on rules 21).
- Commits follow conventional commits (`commitlint.config.mts`); never `--no-verify`.
- Copy the spec's mode row, guard lines, step text, and output template verbatim where it gives them.

## Review Focus

- A source `ENGINEERING.md` with more than 16 entries: `Choose entries` must keep prompting in groups of 4 per question, 4 questions per prompt, until all are offered (Task 2, rehearsal case E).
- A second import run from the same repository written with a different path spelling: ADRs are reused, not duplicated (Task 2 step 5 text; rehearsal case D).
- A `Rule` naming an ADR that no entry's `Decision` names: it is still imported with its chain and the mention rewritten (rehearsal case A, `See ADR-002`).
- A source repository whose agent file sets a non-default `PM state directory`: the source PM root is read from it (rehearsal case F).
- Running `import` during an active workflow: refused by Non-interruption rule 4 (Task 2 guard; checked by reading).

---

### Task 1: pm-adr import takes a file list and an ID map

Constrained by ADR-018 and ADR-001.

**Files:**

- Modify: `skills/pm-design/references/pm-adr/operation.md` (Modes row `import`, line 29; Step 9, lines 122-165; Output (import) note)

**Interfaces:**

- Produces: `pm-adr` `import <folder | files>`. With files, the caller supplies the file list, the new ID for each file, and an ID map (`<source ID> -> <new ID>` or `-> <repo name> <ID>`) covering `ADR-NNN`, `EP-NNN`, `R-NNN`, `RK-NNN`. Called this way it asks no question, writes no output, and does not commit.

- [x] **Step 1: Edit the Modes row** to `import <folder | files>`; append to its When cell: `` `pm-engineering import` hands it the ADRs its entries name``; Effect: `Copy every ADR in the folder, or the listed files, into the decisions folder with new IDs; the originals stay`.
- [x] **Step 2: Edit Step 9** with the spec's "pm-adr `import` with a file list" bullets: list input skips the confirmation and uses the caller's IDs; ID-map rewriting of header and body mentions; an unlisted `Supersedes` target is `none` with the original line kept in `## Context`; an unlisted `superseded by` target is refused (`superseded by none` is not a valid status); called by `pm-engineering import`, it skips its own commit and output. State that a folder import without a map is unchanged.
- [x] **Step 3: Verify**

Run: `bunx markdownlint-cli2 skills/pm-design/references/pm-adr/operation.md`
Expected: `0 error(s)`

- [x] **Step 4: Commit**

```bash
git add skills/pm-design/references/pm-adr/operation.md
git commit -m "feat(pm-adr): import a file list with an ID map (R-061)"
```

### Task 2: pm-engineering import mode

Constrained by ADR-018, ADR-009, ADR-013.

**Files:**

- Modify: `skills/pm-design/references/pm-engineering/operation.md` (description frontmatter, line 3; Modes table, lines 22-28; Guard, lines 33-56; Steps, new step 7 before Commit, which becomes step 8; Output (import) after Output (view))

**Interfaces:**

- Consumes: Task 1's `pm-adr import <files>` with the ID map.
- Produces: mode `import <path>`; output heading `## Engineering imported from <repo name>`.

- [x] **Step 1: Frontmatter description:** add `import` to the verbs and the trigger example `"import the engineering from ../api"`; keep it one line.
- [x] **Step 2: Modes table:** add the spec's row for `import <path>`.
- [x] **Step 3: Guard:** add the spec's three guard bullets (rule 4 during a workflow; source PM root from its `AGENTS.md` or `CLAUDE.md`, else `planning/`, with the refusal line `<path> has no <its PM root>ENGINEERING.md; import needs a repository that uses pm-engineering.`; read only the source `ENGINEERING.md` and needed ADRs). Change the existing "During an active workflow" bullet's list (`add`, `change`, `remove`) to include `import`.
- [x] **Step 4: Steps:** insert `7. **import:**` with sub-steps 1 to 8 from the spec's Design (format upgrade, read source, choose entries with the 4-by-4 multi-select, fit questions, collect ADR chains both ways with the source-chain Decision check and resolved-path reuse and the reused-ADR supersede write, build the ID map, confirm, write through `pm-adr import` then the entries with relative `Source`). Renumber Commit to 8 and add the message `docs(pm): import engineering from <repo name>`; state `import` makes one commit covering the ADRs and `ENGINEERING.md`.
- [x] **Step 5: Output (import):** add the spec's template verbatim, with the line that the ID-rewrites list is exempt from the 5-bullet limit.
- [x] **Step 6: Verify**

Run: `bunx markdownlint-cli2 skills/pm-design/references/pm-engineering/operation.md`
Expected: `0 error(s)`

- [x] **Step 7: Commit**

```bash
git add skills/pm-design/references/pm-engineering/operation.md
git commit -m "feat(pm-engineering): import from another pm-skills repo (R-061)"
```

### Task 3: Tables, upgrade note, and version

**Files:**

- Modify: `skills/pm-help/SKILL.md:49` (`pm-engineering` row: add `import`, example `"import the engineering from ../api"`)
- Modify: `README.md:46` (purpose: `Show, add, change, remove, or import the technology and engineering principles`)
- Modify: `skills/pm-setup/references/AGENTS-section.md:31` (purpose: `Show, add, change, remove, or import technology and principles in the engineering file`) and the same row in the installed section of `AGENTS.md`
- Modify: `skills/pm-setup/references/AGENTS-section.md` and `AGENTS.md`: after the paragraph starting `Version 21 also lets pm-checkpoint (done) close` (reference line 1154), add: `Version 21 also adds pm-engineering import <path>: it copies another pm-skills repository's technology, principles, and the ADRs they name, with their chains, under new IDs (ADR-018). No setting is added.` (backtick the code names).
- Modify: `package.json` through `just bump prerelease`

- [x] **Step 1: Apply the four edits above**, keeping `AGENTS.md`'s installed section equal to the reference minus the marker's `version=`.
- [x] **Step 2: Bump**

Run: `just bump prerelease`
Expected: `package.json` version `21.0.0-pre.17`

- [x] **Step 3: Verify**

Run: `just validate`
Expected: exit 0, no findings
Run: `just test`
Expected: all tests pass
Run: `bunx markdownlint-cli2 README.md AGENTS.md skills/pm-help/SKILL.md skills/pm-setup/references/AGENTS-section.md`
Expected: `0 error(s)`

- [x] **Step 4: Commit**

```bash
git add README.md AGENTS.md package.json skills/pm-help/SKILL.md skills/pm-setup/references/AGENTS-section.md
git commit -m "docs(pm-engineering): list import in the skill tables (R-061)"
```

### Task 4: Rehearsal against scratch repositories

Proves every `Done when` line in `planning/NOW.md`. Run in a fresh folder under the system temp directory (`$env:TEMP/r061-rehearsal`), never inside this repository; follow the edited skill text literally, as a consumer agent would.

**Files:**

- Create (scratch, not committed): `<temp>/source/` and `<temp>/target/`, each `git init`, each with `AGENTS.md` naming `PM state directory: planning/` and a `planning/` from `skills/pm-setup/references/pm-init/templates/` (no `{{` placeholders left).
- Modify: this plan, appending `## Rehearsal results`.

- [x] **Step 1: Build the source:** `planning/ENGINEERING.md` with technologies `Bun` (Decision ADR-001) and `TUnit` (Decision none); principles `EP-001 Work is proved by automated tests` (Rule ends `See ADR-002.`, Decision ADR-003, Check `` `just test` ``) and `EP-002 Scripts are TypeScript` (Applies to `scripts/**`, Check review). `planning/decisions/`: ADR-001 accepted; ADR-002 accepted, superseded by ADR-003; ADR-003 accepted, Supersedes ADR-002. `bun <repo>/skills/pm-docs/references/pm-lint/scripts/lint.ts check planning --root <source>` is clean.
- [x] **Step 2: Build the target:** `planning/ENGINEERING.md` with technology `bun` (lowercase, to test case-insensitive skip) and no principles; no `justfile`.
- [x] **Step 3: Case A, import all** from the target with `pm-engineering import ../source`. Expected: `bun` skipped and listed; `TUnit`, EP-001, EP-002 written; ADR-001 to ADR-003 imported as new IDs with `Source: ../source/planning/decisions/...`; the ADR-002/003 pair agrees; EP-001's `Decision` is the new ADR-003 ID and its `Rule` says `See <new ADR-002 ID>.`; fit question asked for EP-001's `just test` (no `justfile`) and EP-002's `scripts/**` (no path).
- [x] **Step 4: Lint the target**

Run: `bun <repo>/skills/pm-docs/references/pm-lint/scripts/lint.ts check planning --root <target>`
Expected: `pm-lint: clean`

- [x] **Step 5: Case B, refusal:** `pm-engineering import <temp>/empty` on a folder with no `planning/ENGINEERING.md`. Expected: the one refusal line, nothing written.
- [x] **Step 6: Case D, re-run** with `pm-engineering import <absolute path of source>`. Expected: every entry skipped, every ADR reused, no new ADR files.
- [x] **Step 7: Case E, many entries:** add 18 technologies to the source and run `Choose entries`. Expected: two prompts, all 18 offered, 4 per question.
- [x] **Step 8: Case F, non-default PM root:** rename the source's `planning/` to `pm/` and set `PM state directory: pm/`. Expected: the import reads `pm/ENGINEERING.md`.
- [x] **Step 9: Record** each case's result (pass or the failing line) under `## Rehearsal results` in this plan. A failure goes back to Task 1 or 2 before this step is checked.
- [x] **Step 10: Commit**

```bash
git add docs/superpowers/plans/2026-11-30-pm-engineering-import.md
git commit -m "docs(plan): R-061 import rehearsal results"
```

### Task 5: Final verification

- [x] **Step 1:** Run `just lint-check`. Expected: exit 0.
- [x] **Step 2:** Confirm each `## Done when` line in `planning/NOW.md` against Task 3's output and the rehearsal results; list any unproven line instead of checking this box.

## Rehearsal results

Run 2026-11-30 by a separate agent in `%TEMP%\r061-rehearsal`, following the skill text literally (recommended options taken). First run found ten gaps, fixed in 7e4ac1a and 0e0a708; the cases below are the re-run on the fixed text.

- Case A (A2): PASS. `bun` skipped (case-insensitive); TUnit, EP-001, EP-002 written; source ADR-002 -> ADR-001 and ADR-003 -> ADR-002, pair agrees; EP-001 `Rule ... See ADR-001.`, `Decision: ADR-002`; fit questions asked with `Check: review (recommended)` and `Keep scripts/** (recommended)`; committed `docs(pm): import engineering from source`; `pm-lint: clean`. Source ADR-001 is not imported because its entry (Bun) is skipped, as the spec says (plan expectation corrected; ledger ruling).
- Case B: PASS. `<temp>\empty has no planning/ENGINEERING.md; import needs a repository that uses pm-engineering.`; nothing written.
- Case D (D1, re-run with the absolute path): PASS. `Nothing to import from source: all 4 entries are already here.`; nothing written.
- Case D (D2, reuse): PASS. Only the new EP-003 offered; source ADR-003 and ADR-002 reused as local ADR-002 and ADR-001 by resolved `Source`; no ADR files added; EP-003 names ADR-002; lint clean.
- Case E (E2, 21 entries): PASS. Two prompts, questions of 4, 4, 4, 4 then 3, 2; no 1-option question, no Explain escape; lint clean.
- Case F: PASS (first run; text unchanged since). Source PM root read from `PM state directory: pm/`; `Source` is `../source-pm/pm/...`; lint clean.
- Lint command: `lint.ts check --root <repo>`, not `check planning --root <repo>` (which prints `no PM files given`).
- Case G (final review, reused ADR superseded): RED on the old text (`Supersedes: none`, confirmed by the rehearsal agent); GREEN on c95b2fe's predecessor: source ADR-004 imported as ADR-003 with `Supersedes: ADR-002`, local ADR-002 `superseded by ADR-003`, EP-004 names ADR-003. Two `decision-current` warnings on earlier-imported entries led to c95b2fe, which moves their `Decision` to the new ID in the same run.
