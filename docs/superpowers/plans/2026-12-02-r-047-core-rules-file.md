# R-047 Core rules file and a 15 KB managed section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut the managed section to 13,000 characters or less by moving every shared rule except the skill table, the Non-interruption rules, and Read before deciding into `skills/pm-setup/references/rules.md`, and make `just validate` enforce a 15,000-character cap.

**Architecture:** Text moves verbatim from `AGENTS-section.md` into `rules.md`; the `## Rule files` index gains the moved headings, so `scripts/rule-files.ts` (ADR-020) rejects every stale citation. A new dependency-free module `scripts/section-budget.ts` checks the cap and the kept headings. Skills read `rules.md` once per session; quick writes read named sections only (ADR-022).

**Tech Stack:** Markdown skills, Bun + TypeScript scripts (`bun test`), `just`, markdownlint-cli2.

**Spec:** `docs/superpowers/specs/2026-12-02-r-047-core-rules-file-design.md`

## Global Constraints

- Branch `feat/r-047-core-rules-file-and-a-15-kb-managed-section`; do not create another.
- ADRs: ADR-020 (index and citation form `(<pm-setup skill>/references/<file>: <Term>)`), ADR-022 (core rules file, quick writes read named sections, 15,000 cap), ADR-008 (cost = characters / 4), ADR-021 (contributing wiki holds repository instructions; `AGENTS.md` top part stays 3,000 characters or less).
- Section size, CRLF normalised to LF, start marker to end marker: at most 15,000 (validate) and at most 13,000 when the item closes.
- Moved text is verbatim, except repointed citations, the Non-interruption trim, the rule 4 fix, and the reworded **Rules** sentence.
- Every Non-interruption rule keeps its number and its bold first sentence.
- Single-word Shared definitions terms (`Limits`, `Owner`, `RAG`, `Revision`, ...) are never listed in the index; `Shared definitions` is one index entry.
- Commit subjects are lower case after the type (commitlint `subject-case`), for example `feat(pm-setup): move the shared rules to rules.md (R-047)`.
- After any edit to `AGENTS-section.md`, reinstall it into `AGENTS.md`:

  ```powershell
  bun -e "const fs=require('fs');const s=fs.readFileSync('skills/pm-setup/references/AGENTS-section.md','utf8').replace(/<!-- pm-skills:start version=\d+ -->/,'<!-- pm-skills:start -->').trimEnd();const a=fs.readFileSync('AGENTS.md','utf8');fs.writeFileSync('AGENTS.md',a.replace(/<!-- pm-skills:start -->[\s\S]*?<!-- pm-skills:end -->/,()=>s));"
  ```

- Measure the section with:

  ```powershell
  bun -e "console.log(require('fs').readFileSync('skills/pm-setup/references/AGENTS-section.md','utf8').replace(/\r\n/g,'\n').length)"
  ```

## Review Focus

- A `(Shared definitions: <Term>)` or bare `(Shared definitions)` citation of a term that is not itself in the index: `rule-files.ts` must still flag it once `Shared definitions` moves (Task 1 test).
- A skill opening line that still says "Follow the ... Shared definitions ... in the pm-skills section": flagged by `followTerms` once the index lists `Shared definitions` (Task 3 verification).
- `/pm-shape` typed mid-workflow: rule 4 must say it parks (rule 5), with no question (Task 4 grep).
- A capture run in a background subagent with an empty context: its handoff names the `rules.md` headings it needs (Task 3 grep on `rules.md` `## Quick capture`).
- A copied install missing `rules.md`: `pm-help` diagnose prints `Reference file missing: rules.md` (Task 5 validate pin).

---

### Task 1: Section budget check and the Shared definitions citation form

**Files:**

- Create: `scripts/section-budget.ts`
- Create: `scripts/section-budget.test.ts`
- Modify: `scripts/rule-files.ts` (`oldCitations`)
- Modify: `scripts/rule-files.test.ts`

**Interfaces:**

- Produces: `export const SECTION_LIMIT = 15_000;` and `export function sectionBudgetErrors(section: string): string[]` in `scripts/section-budget.ts`. Wired into `validate.ts` in Task 4.

- [ ] **Step 1: Write the failing tests** in `scripts/section-budget.test.ts`:
  - `"passes a section at the limit with the kept headings"`: a section built from `<!-- pm-skills:start version=21 -->\n`, `## Rule files`, `## Read before deciding (mandatory)`, `## Non-interruption rules (mandatory)`, padding, `<!-- pm-skills:end -->`, at exactly 15,000 LF characters → `[]`.
  - `"fails one character over"`: 15,001 → `["AGENTS-section.md: 15001 characters, over the 15,000 limit (ADR-022)"]`.
  - `"counts CRLF as LF"`: the 15,000 section with `\n` replaced by `\r\n` → `[]`.
  - `"reports each missing kept heading"`: drop `## Read before deciding (mandatory)` → `["AGENTS-section.md: missing ## Read before deciding (mandatory)"]`.
  - `"ignores text outside the markers"`: 500 characters before the start marker do not count.
- [ ] **Step 2: Add failing tests to `scripts/rule-files.test.ts`** with an index whose `rules.md` row is `Shared definitions, Challenge protocol, Quick capture, Reference legend`:
  - `"(Shared definitions: Claimable)"` → `moved(1, "Shared definitions", "rules.md")`.
  - `"a brief (Shared definitions)"` → the same error.
  - `"(<pm-setup skill>/references/rules.md: Claimable)"` → `[]`.
  - A section containing `## Challenge protocol (mandatory)` → `AGENTS-section.md:<n>: ## Challenge protocol (mandatory) belongs in references/rules.md`.
- [ ] **Step 3: Run and see them fail.** `bun test scripts/section-budget.test.ts scripts/rule-files.test.ts` → FAIL (module missing; the two Shared definitions cases not flagged).
- [ ] **Step 4: Implement.** `sectionBudgetErrors`: slice from `<!-- pm-skills:start` to the end of `<!-- pm-skills:end -->`, normalise CRLF, compare with `SECTION_LIMIT`; then check the three headings as whole lines. In `oldCitations`, when the index maps `Shared definitions` and a parenthesised body matches `/^\s*Shared\s+definitions\b/` without `references/<file>` for that file, push one hit for `Shared definitions`.
- [ ] **Step 5: Run and see them pass.** `bun test scripts/` → PASS.
- [ ] **Step 6: Commit.** `git commit -m "feat(scripts): section budget check and shared definitions citations (R-047)"`

### Task 2: Move the shared rules to `rules.md`

**Files:**

- Modify: `skills/pm-setup/references/AGENTS-section.md`
- Modify: `skills/pm-setup/references/rules.md`
- Modify: `AGENTS.md` (reinstall)

**Interfaces:**

- Consumes: the index format of ADR-020.
- Produces: `rules.md` headings, used verbatim as citation terms by Task 3: `## Shared definitions`, `## Roadmap order and edits (mandatory)`, `## Bounded operations (mandatory)`, `## Challenge protocol (mandatory)`, `## Persistence (mandatory)`, `## Context budget (mandatory)`, `## Asking the user (mandatory)`, `## Communication contract (all pm-* output)`, `## Mid-workflow detail` (empty until Task 4), `## Quick capture`, `## Reference legend`.

- [ ] **Step 1: Move the text.** Cut every Shared definitions entry except **Rules** and **Read before deciding** into `rules.md` `## Shared definitions` (merge with its existing entries), and cut the seven `(mandatory)` / `Communication contract` sections whole, in the order above. Keep the file header line; add under it: `Every PM skill reads this file once per session, before its first step; a quick write reads only the sections it cites. The Non-interruption rules in the managed section override anything here.`
- [ ] **Step 2: Rework the section.** Replace `## Shared definitions` with `## Read before deciding (mandatory)` holding the **Read before deciding** text verbatim. Put the **Rules** sentence in the intro: `"The rules" means this section and the files in **Rule files**.` Change the `## Rule files` intro to say every PM skill reads `rules.md` once per session and reads another file when a step cites it. Set the `rules.md` row to: `Shared definitions, Roadmap order and edits, Bounded operations, Challenge protocol, Persistence, Context budget, Asking the user, Communication contract, Mid-workflow detail, Quick capture, Reference legend`.
- [ ] **Step 3: Repoint citations inside the section and the reference files** (`(rules: Context budget)` → `(<pm-setup skill>/references/rules.md: Context budget)`, `(Shared definitions: X)` likewise). Inside `rules.md`, a citation of its own heading stays `(rules: <Term>)` only for `Non-interruption rule N` and `Read before deciding`.
- [ ] **Step 4: Reinstall and check the move.** Run the reinstall command, then `just validate`. Expected: every remaining error is `skills/pm-*/SKILL.md:<n>: <Term> moved to references/rules.md; cite it there`, plus `AGENTS-section.md: missing **Every plan handoff**` (Task 4 moves that pin); no other error names `AGENTS-section.md`, `upgrade.md`, `formats.md`, `git.md`, or `rules.md`. Run the measure command: about 14,500 or less.
- [ ] **Step 5: Verbatim check.** `git diff --word-diff skills/pm-setup/references/` shows only moved blocks, repointed citations, the new header line, the **Rules** sentence, and the index row.
- [ ] **Step 6: Commit.** `git commit -m "feat(pm-setup): move the shared rules to rules.md (R-047)"`

### Task 3: Skills read `rules.md`

**Files:**

- Modify: every `skills/pm-*/SKILL.md`; `skills/*/references/*.md` that cite moved terms; `skills/pm-setup/references/rules.md` (`## Quick capture`).

**Interfaces:**

- Consumes: Task 2 headings.

- [ ] **Step 1: Opening lines.** Rewrite each `Follow the Non-interruption rules, ...` paragraph as the spec's form: `Read <pm-setup skill>/references/rules.md once per session, before the first step, and follow its <sections today>, and the Non-interruption rules in the pm-skills section of the agent instructions file (AGENTS.md or CLAUDE.md).` Keep the `git.md` sentence where one exists.
- [ ] **Step 2: Quick writes (ADR-022).** In `pm-park` and `pm-risk` (capture), `pm-adr` (`new`, `supersede`, `accept`), `pm-checkpoint` (`stage`, `push`, `pop`), and `pm-help` (explain), the opening line or the mode's first step says: read only the `rules.md` sections this mode cites, by heading, unless the session has read the whole file. In `rules.md` `## Quick capture`, the background handoff names the headings to read: `## Quick capture`, `## Shared definitions`.
- [ ] **Step 3: Repoint every other explicit citation** that `just validate` lists, to `(<pm-setup skill>/references/rules.md: <Term>)`, keeping bold where it is today (`**Every plan handoff**`, `**Every design handoff**`).
- [ ] **Step 4: Verify.** `just validate` → passes except the `**Every plan handoff**` section pin (fixed in Task 4). `rg -n "in the pm-skills section of the agent" skills/*/SKILL.md` → every hit also names `references/rules.md` in the same paragraph.
- [ ] **Step 5: Commit.** `git commit -m "feat(skills): read the core rules file once per session (R-047)"`

### Task 4: Trim the Non-interruption rules, fix rule 4, and enforce the cap

**Files:**

- Modify: `skills/pm-setup/references/AGENTS-section.md`, `rules.md` (`## Mid-workflow detail`), `git.md` (new `### PM git commands` under the git rules, and its index entry), `scripts/validate.ts`, `AGENTS.md` (reinstall).

**Interfaces:**

- Consumes: `sectionBudgetErrors` (Task 1).

- [ ] **Step 1: Trim** rules 3, 6, 9, and 10 to the spec's table (ceilings: about 1,100, 900, 400, 350), moving the detail verbatim into `## Mid-workflow detail` under `- **Rule 3:**`, `- **Rule 6:**`, `- **Rule 9:**`, `- **Rule 10:**`, and rule 6's list of state-changing git commands into `git.md` `PM git commands`. Each trimmed rule ends `Detail: <pm-setup skill>/references/rules.md: Mid-workflow detail.` (rule 6 also cites `git.md: PM git commands`). Add `PM git commands` to the `git.md` index row.
- [ ] **Step 2: Rule 4 fix.** Rule 4 opens: `If the user names another PM skill mid-workflow, other than one rule 2 or 3 allows, do not run it; pm-shape parks the idea instead (rule 5).` The question text and options stay as they are.
- [ ] **Step 3: Wire the budget.** In `scripts/validate.ts`, after the start and end marker checks, `for (const m of sectionBudgetErrors(section)) fail(m);`. Change the `**Every plan handoff**` pin to read `skills/pm-setup/references/rules.md` with message `rules.md: missing **Every plan handoff**`.
- [ ] **Step 4: Reinstall and measure.** Reinstall; the measure command prints 13,000 or less. If not, trim rules 3, 6, 9, 10 further (never 1, 2, 5, 7, 8).
- [ ] **Step 5: Verify.** `just validate` → `validate: <n> skills OK`. `rg -n "pm-shape. parks the idea" skills/pm-setup/references/AGENTS-section.md` → one hit. `bun test scripts/` → PASS.
- [ ] **Step 6: Commit.** `git commit -m "feat(pm-setup): trim the non-interruption rules to fit 15 KB (R-047)"`

### Task 5: `pm-help` diagnose reports a missing reference file

**Files:**

- Modify: `skills/pm-help/SKILL.md` (diagnose table; guide text on where the rules live), `scripts/validate.ts`.

- [ ] **Step 1: Failing pin.** In `validate.ts`, fail with `skills/pm-help/SKILL.md: diagnose has no missing reference file check` unless `help` includes `Reference file missing: <file>`. Run `just validate` → FAIL with that message.
- [ ] **Step 2: Add the check** after check 3, renumbering 4 to 17 as 5 to 18: `Every file named in the ## Rule files table of the installed section exists in the installed pm-setup's references/; skipped when check 1 fails` | `Reference file missing: <file>` (one per file) | `npx skills update`, then `pm-setup`. Update any text that cites a diagnose check by number (`rg -n "check [0-9]+" skills/pm-help`).
- [ ] **Step 3: Verify.** `just validate` → OK.
- [ ] **Step 4: Commit.** `git commit -m "feat(pm-help): diagnose a missing reference file (R-047)"`

### Task 6: Upgrade note, docs, version, and the context report

**Files:**

- Modify: `skills/pm-setup/references/upgrade.md` (after line 235's paragraph), `docs/wiki/contributing/Architecture.md`, `docs/wiki/contributing/Conventions.md`, `AGENTS.md` top-part index row for `AGENTS-section.md` (stay within 3,000 characters, ADR-021), `package.json` (via `just bump prerelease`).
- Create: `planning/research/2026-12-02-context-after-r-047.md`

- [ ] **Step 1: Upgrade note.** A `Version 21 also` paragraph: the shared rules moved to `rules.md`; every PM skill reads it once per session and quick writes read named sections; the section is capped at 15,000 characters; rule 4 now parks `/pm-shape` typed mid-workflow.
- [ ] **Step 2: Docs.** Lines that say the shared rules live in the managed section name `skills/pm-setup/references/rules.md` (`rg -n "managed section" docs/wiki/contributing AGENTS.md`).
- [ ] **Step 3: Bump.** `just bump prerelease` → `package.json` is `21.0.0-pre.22`.
- [ ] **Step 4: Report.** Run `bun skills/pm-help/scripts/context.ts --root .` and write the report in the format of `planning/research/2026-12-01-context-after-r-046.md` (Report table; Against the baseline with an `After R-047` column; Findings, including the `claim` and `checkpoint` lines R-049 compares against; Next naming R-062 Re-rehearse the guards after the context cut).
- [ ] **Step 5: Full check.** `just lint-check` → passes (validate, test, pm-lint, package-test, markdownlint).
- [ ] **Step 6: Commit.** `git commit -m "docs(pm-setup): upgrade note and context report for the core rules file (R-047)"`

## Done when (verification)

- Measure command → 13,000 or less; `just validate` fails with a section of 15,001 (Task 1 test).
- `rules.md` holds the moved headings; every `skills/pm-*/SKILL.md` names `references/rules.md` (Task 3 Step 4).
- `pm-help` diagnose has `Reference file missing: <file>` (Task 5).
- `just lint-check` passes.
