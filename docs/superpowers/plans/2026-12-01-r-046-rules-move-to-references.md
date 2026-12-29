# R-046 Rules move to references Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the upgrade, file-format, git and commit rules, Quick capture, and Reference legend out of the managed section into four `skills/pm-setup/references/` files. The section points to them through a `## Rule files` index, and `just validate` enforces the citations.

**Architecture:** The text moves verbatim; only the citations are repointed. A dependency-free module, `scripts/rule-files.ts`, parses the index and checks every citation, and `scripts/validate.ts` calls it. The context report already follows `references/` citations. It is changed so it never counts `AGENTS-section.md` a second time.

**Tech Stack:** Markdown, TypeScript on Bun (`bun test`), `just`, markdownlint-cli2.

**Spec:** `docs/superpowers/specs/2026-12-01-r-046-rules-move-to-references-design.md`

## Global Constraints

- Moved text is verbatim. The only changes are repointed citations and each file's header (spec: Constraints).
- The citation form is `(<pm-setup skill>/references/<file>: <Term>)`. In-line bold uses and `<PM base>`-style placeholders stay (spec: Citations; ADR-020 Managed section points to pm-setup reference files).
- Estimates are characters / 4 (ADR-008 Context cost is estimated as characters / 4). The target is `always` ≤ 15,211 estimated tokens.
- The rules stay at 21. `package.json` moves forward with `just bump prerelease`. `skills/pm-setup/references/pm-init/templates/config.md` is unchanged.
- No new behaviour. `pm-setup` and `pm-help` change only the path they cite.
- There is no `scripts/validate.test.ts`. The check lives in `scripts/rule-files.ts` with `scripts/rule-files.test.ts`, following `scripts/skill-counts.ts`.
- Principles: none apply, because `planning/ENGINEERING.md` does not exist.

## Review Focus

1. **Short terms and the terms that stay.** `ADR`, `Brief`, `Bug`, and `Remote` move, but `ADR IDs` and `Risk IDs` stay. "a brief" in running prose is not a citation. The check must flag `(Shared definitions: ADR)` and must not flag `(Shared definitions: ADR IDs)` or plain prose. Covered by the Task 1 tests `does not flag a staying term that starts with a moved term` and `ignores in-line bold and prose`.
2. **Skill intro paragraphs.** Each skill opens with "Follow the … Feature branches … Committing PM state … in the pm-skills section". That paragraph is an explicit citation of the sections that moved, and it must name the file. Covered by the Task 1 test `flags a Follow-the paragraph that names a moved section without its file`.
3. **Old citations without parentheses.** A `rules: **Term**` citation inside a longer parenthesis, such as `(rules: Committing PM state, step 3)`, must be caught. Covered by the Task 1 test `flags every old citation form`.
4. **A CRLF checkout on Windows** must not break the index parse or the line numbers. Covered by the Task 1 test `parses the index with CRLF line endings`.
5. **The section citing its own file.** The moved **Skills version** text names `references/AGENTS-section.md`, which must not double-count the section in `resume` or `claim`. Covered by the Task 2 test.

---

### Task 1: Rule-files check module

**Files:**

- Create: `scripts/rule-files.ts`
- Test: `scripts/rule-files.test.ts`

**Interfaces:**

- Produces:
  - `parseRuleFiles(section: string): Map<string, string> | null`. It maps each term to its file name (`git.md`), taken from the `## Rule files` table rows (the backticked file name, then its comma-separated terms). It returns`null` when the heading is missing.
  - `ruleFileErrors(section: string, files: { path: string; text: string }[], existing: Set<string>): string[]`. `existing` holds the file names present in `skills/pm-setup/references/`. `files` holds every `skills/*/SKILL.md`, `AGENTS-section.md`, and the four reference files, with repository-relative paths. It returns error strings in the exact formats below, and `[]` when clean.

Error formats, copied exactly from the spec's Validation section:

- `AGENTS-section.md: missing ## Rule files index`
- `AGENTS-section.md: Rule files lists <file>, which is missing`
- `<path>:<line>: cites references/<name>.md, which is missing`. This applies only to a citation with the `<pm-setup skill>/` prefix, or an unprefixed one inside `skills/pm-setup/`.
- `<path>:<line>: <Term> moved to references/<file>; cite it there`
- `AGENTS-section.md:<line>: <Version N line | heading> belongs in references/<file>`

Old citation forms to flag, for a moved term `T` whose file is `F`, when the same parenthesis does not name `references/F`:

- `(rules: T…)`, `(rules: **T**…)`, `(Shared definitions: T…)`, `**T** (Shared definitions…`, `(T, step N)`, `(T, rule N)`, and `rules: T` inside any parenthesis.
- A paragraph that begins `Follow the` and names `T` without naming `references/F` anywhere in that paragraph.
- Terms are matched whole and longest first. A term followed by `IDs` is not a match (`ADR IDs`, `Risk IDs`).

- [x] **Step 1: Write the failing tests** in `scripts/rule-files.test.ts`, with these cases and assertions:
  - `parses the index`: given a section with the spec's `## Rule files` table, `parseRuleFiles(...).get("PM sync") === "git.md"` and `.get("Quick capture") === "rules.md"`.
  - `parses the index with CRLF line endings`: the same text with `\r\n` gives the same map.
  - `reports a missing index`: `ruleFileErrors("# x\n", [], new Set())` contains `AGENTS-section.md: missing ## Rule files index`.
  - `reports a listed file that is missing`: an index row for `git.md` with `existing` empty yields `AGENTS-section.md: Rule files lists git.md, which is missing`.
  - `reports a cited reference that is missing`: a file `skills/pm-x/SKILL.md` whose line 3 is `(<pm-setup skill>/references/nope.md: PM sync)` yields `skills/pm-x/SKILL.md:3: cites references/nope.md, which is missing`.
  - `flags every old citation form`: one fixture line per form above, each yields `<path>:<line>: <Term> moved to references/<file>; cite it there`.
  - `accepts the new citation form`: `(<pm-setup skill>/references/git.md: Committing PM state)` yields `[]`.
  - `does not flag a staying term that starts with a moved term`: `(Shared definitions: ADR IDs)` yields `[]`.
  - `ignores in-line bold and prose`: `run **Pull latest** first; a brief exists` yields `[]`.
  - `flags a Follow-the paragraph that names a moved section without its file`: `Follow the Feature branches and Committing PM state in the pm-skills section` yields two errors. The same paragraph with `and <pm-setup skill>/references/git.md` added yields none.
  - `flags moved material left in the section`: a section containing a line `Version 11 adds …` and a heading `## Feature branches (mandatory)` yields two `belongs in references/…` errors.

- [x] **Step 2: Run the tests and confirm they fail**
  - Run: `bun test scripts/rule-files.test.ts`
  - Expected: FAIL, because the module is not found.

- [x] **Step 3: Implement `parseRuleFiles` and `ruleFileErrors`** in `scripts/rule-files.ts`.
  - Normalise `\r\n` first, and keep 1-based line numbers.
  - The `Version N` and heading check uses the map, with `Version N` lines mapped to `upgrade.md`.

- [x] **Step 4: Run the tests and confirm they pass**
  - Run: `bun test scripts/rule-files.test.ts`
  - Expected: all pass.

- [x] **Step 5: Commit.** Message: `test(validate): rule-files citation check (R-046)`.

  ```bash
  git add scripts/rule-files.ts scripts/rule-files.test.ts
  git commit -m "test(validate): rule-files citation check (R-046)"
  ```

### Task 2: Context report never re-counts the section

**Files:**

- Modify: `skills/pm-help/scripts/sources.ts` (`followReferences`, around lines 124-140)
- Test: `skills/pm-help/scripts/context.test.ts`

**Interfaces:**

- Consumes: none.
- Produces: `followReferences(start, root, home)`. The signature is unchanged. It now skips any reference whose basename is `AGENTS-section.md`: it is neither listed nor reported missing.

- [x] **Step 1: Write the failing test.** `followReferences skips AGENTS-section.md`. In a temporary root, `skills/pm-setup/references/upgrade.md` contains `references/AGENTS-section.md` and `AGENTS-section.md` exists. The start file cites `<pm-setup skill>/references/upgrade.md`. Assert that `files` equals `[<…>/upgrade.md]` and `missing` equals `[]`.
- [x] **Step 2: Run the test and confirm it fails**
  - Run: `bun test skills/pm-help/scripts/context.test.ts`
  - Expected: the new test fails, because `files` also lists `AGENTS-section.md`.
- [x] **Step 3: Skip the file.** In `visit`, add `if (basename(ref) === "AGENTS-section.md") continue;` before the `seen` check.
- [x] **Step 4: Run the tests and confirm they pass**
  - Run: `bun test skills/pm-help/scripts/context.test.ts`
  - Expected: all pass.
- [x] **Step 5: Commit.** Message: `fix(pm-help): context report skips the managed section reference (R-046)`.

### Task 3: Move the text into the four reference files

**Files:**

- Create: `skills/pm-setup/references/upgrade.md`, `formats.md`, `git.md`, `rules.md`
- Modify: `skills/pm-setup/references/AGENTS-section.md`
- Modify: `AGENTS.md`. Reinstall the managed section between the markers: the reference text with `version=21` removed from the start marker.

**Interfaces:**

- Consumes: Task 1's index format (one row per file: the backticked file name, then its comma-separated terms).
- Produces: the four files and the `## Rule files` index. Its rows are exactly the spec's table under "The pointer index", with `Engineering file` in the `formats.md` row.

- [x] **Step 1: Write the four files.** Each starts with `# <Title>`, then one header line: `Part of the pm-skills rules, installed with pm-setup. The version of record is Rules version in <PM root>/config.md.` Then comes the moved text under its original headings, cut verbatim from the section. The spec's "What moves where" table lists the blocks: definitions keep their `- **Term:**` bullets, and `## … (mandatory)` headings keep `(mandatory)`.
- [x] **Step 2: Cut the section.** Delete the moved blocks from `AGENTS-section.md`. Add the `## Rule files` section, with the spec's wording, right after the skill table and before `## Shared definitions`.
- [x] **Step 3: Repoint the citations in the section and the reference files.**
  - In `AGENTS-section.md`, every old-form citation of a moved term becomes `(<pm-setup skill>/references/<file>: <Term>)`. Examples: Non-interruption rule 6, Claimable, Completion record, and Persistence.
  - Inside a reference file, a citation of a term in another reference file is `(<file>: <Term>)`, and a citation of a term that stayed in the section is `(rules: <Term>)`.
- [x] **Step 4: Reinstall the section into `AGENTS.md`.** Replace the text between `<!-- pm-skills:start -->` and `<!-- pm-skills:end -->` with the reference text, without `version=21`.
- [x] **Step 5: Verify**
  - Run: `bunx markdownlint-cli2 skills/pm-setup/references/*.md AGENTS.md`. Expected: 0 issues.
  - Run: `bun -e "const s=require('fs').readFileSync('skills/pm-setup/references/AGENTS-section.md','utf8'); console.log(s.length, /^Version \d+/m.test(s))"`. Expected: a length of about 38,000 or less, and `false`.
- [x] **Step 6: Commit.** Message: `refactor(pm-setup): move upgrade, format, git rules to references (R-046)`.

### Task 4: Repoint the skills and enforce the check

**Files:**

- Modify: `skills/*/SKILL.md`, the 22 skills that hold old-form citations: pm-adr, pm-board, pm-bug, pm-checkpoint, pm-discover, pm-docs-site, pm-engineering, pm-export, pm-init, pm-item, pm-lint, pm-next, pm-park, pm-pause, pm-purview, pm-rejoin, pm-resume, pm-review, pm-risk, pm-roadmap, pm-shape, pm-strategy. Also every skill whose `Follow the …` paragraph names a moved section.
- Modify: `AGENTS.md`, the top part only. Repoint the four pointers listed under the spec's Citations: the upgrade notes go to `upgrade.md`; *Committing PM state* and *Feature branches* go to `git.md`; "file formats" goes to `formats.md`.
- Modify: `scripts/validate.ts`

**Interfaces:**

- Consumes: Task 1's `ruleFileErrors(section, files, existing)`.

- [x] **Step 1: Wire the check into `validate.ts`.** Call `ruleFileErrors` with:
  - the `section` it already reads
  - every `skills/*/SKILL.md` plus `AGENTS-section.md` and the four reference files, with repository-relative paths
  - `existing`, from `readdirSync("skills/pm-setup/references")`

  Push each returned string through `fail`.
- [x] **Step 2: Run `just validate` and confirm it fails.** Expected: a list of `<Term> moved to references/<file>; cite it there` lines across the skills. That list is the worklist for Step 3.
- [x] **Step 3: Rewrite each listed citation** to `(<pm-setup skill>/references/<file>: <Term>)`.
  - In each `Follow the …` paragraph, drop the moved section names from the list. Add `, and <pm-setup skill>/references/<file> (<moved sections>)`, for example `<pm-setup skill>/references/git.md (Feature branches, Committing PM state)`.
  - `pm-resume`, `pm-rejoin`, and `pm-next` name `<pm-setup skill>/references/upgrade.md` in the Guard line that runs the upgrade check. `pm-setup` and `pm-pause` do the same where they cite it.
- [x] **Step 4: Repoint the top part of `AGENTS.md`** as listed under Files.
- [x] **Step 5: Verify**
  - Run: `just validate`. Expected: exit 0.
  - Run: `just lint-check`. Expected: exit 0, which includes `just test` and `just pm-lint`.
- [x] **Step 6: Commit.** Message: `refactor(skills): cite the pm-setup rule files (R-046)`.

### Task 5: Measure, bump, and record

**Files:**

- Create: `planning/research/2026-12-01-context-after-r-046.md`
- Modify: `package.json` (through `just bump prerelease`)

- [x] **Step 1: Run the report.** Run `bun skills/pm-help/scripts/context.ts --root .`. Expected: the `always` row is at most 15,211, and no line reports a missing reference. If `always` is above 15,211, stop and report the number. Do not move more text: that is R-047's scope.
- [x] **Step 2: Write the research report.** It follows the layout of `planning/research/2026-11-24-context-baseline.md`: Item, Command, Commit, and Estimate (ADR-008); the report table; the change from the baseline for each session; and the `## Next` line naming R-047 Core rules file and a 15 KB managed section.
- [x] **Step 3: Bump the version.** Run `just bump prerelease`. Expected: `package.json` moves to the next `21.0.0-pre.N`, and the marker stays `version=21`.
- [x] **Step 4: Run the full verification**
  - `just validate`: exit 0
  - `just lint-check`: exit 0
  - `just test`: exit 0
  - `just version-check`: exit 0
  - `bun skills/pm-help/scripts/context.ts --root .`: `always` ≤ 15,211
- [x] **Step 5: Commit `package.json` only.** Message: `chore(release): bump prerelease for R-046`. The research report is in the PM root, so `pm-checkpoint` (`done`) commits it with the completion record.
