# R-048 AGENTS.md top part into dedicated files Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cut the part of `AGENTS.md` above `<!-- pm-skills:start -->` from 18,352 to 3,000 characters or less by moving its content into `docs/wiki/contributing/`, and guard the limit in `scripts/validate.ts`.

**Architecture:** Content moves, it is not rewritten (ADR-021 Repository instructions live in the contributing wiki). The wiki pages become the one source; `AGENTS.md` keeps a repository paragraph, the always-apply rules, and an index table. A pure helper `scripts/agents-top.ts` (pattern: `scripts/rule-files.ts`) computes the errors; `validate.ts` calls it.

**Tech Stack:** Markdown, Bun, TypeScript, `bun:test`, markdownlint-cli2.

**Spec:** `docs/superpowers/specs/2026-12-01-r-048-agents-md-top-part-design.md`

## Global Constraints

- Branch: `feat/r-048-repository-agents-md-top-part-into-dedicated-files` (checked out; create no other).
- No change under `skills/`, to the managed section, or to the rules version (no `just bump`).
- Top part limit: 3,000 characters, counted after normalising `\r\n` to `\n` (ADR-008 Context cost is estimated as characters / 4).
- Every instruction in today's top part survives in exactly one file; only duplicates against the existing wiki pages are merged and stale lines corrected.
- Commit subjects are lower case (commitlint `subject-case`), for example `docs(wiki): ...`.
- Principles: none (no `planning/ENGINEERING.md`).

## Review Focus

- A Windows CRLF checkout must count the same as CI: `agentsTopErrors` normalises line endings (Task 2 test `counts CRLF as LF`).
- Index links with anchors (`docs/wiki/contributing/Development.md#hooks`) resolve to the file (Task 2 test `strips anchors`).
- External links (`https://`, `mailto:`) and in-page anchors (`#x`) are not checked as files (Task 2 test `ignores external links`).
- `AGENTS.md` without a start marker reports an error instead of throwing (Task 2 test `missing marker`).
- Pages that sent readers to `AGENTS.md` for detail (`Development.md` "Full conventions are in AGENTS.md", `.github/copilot-instructions.md`) still lead to the content: Task 1 step 6 and Task 2 step 6.

---

### Task 1: Move the content into `docs/wiki/contributing/`

**Files:**

- Create: `docs/wiki/contributing/Architecture.md`, `docs/wiki/contributing/Versions-and-Releases.md`, `docs/wiki/contributing/Conventions.md`
- Modify: `docs/wiki/contributing/Development.md`, `docs/wiki/contributing/Repository-Layout.md`, `docs/wiki/_Sidebar.md`, `docs/wiki/Home.md:91-92`, `README.md:95-96`

**Interfaces:**

- Produces: the five page paths above; Task 2's index links to each.

- [ ] **Step 1: Save the old top part for the audit**

Run: `bun -e "const a=await Bun.file('AGENTS.md').text(); await Bun.write('../r048-old-top.md', a.slice(0, a.indexOf('<!-- pm-skills:start')))"`
Expected: `../r048-old-top.md` exists (outside the repo), about 18,352 characters.

- [ ] **Step 2: Write `Architecture.md`** from `## Project structure and architecture`: the lifecycle paragraph, `pm-export` and its schema contract and scripts, `pm-lint`, `pm-docs-site` and the package and `docs-site/`, the item/board/status skills, shared definitions and rule files, and maintaining the managed section and its version markers. Title `# Architecture`, one-line lead, then `##` sections per area.

- [ ] **Step 3: Write `Versions-and-Releases.md`** from the release half of `## Build, test, and lint` (from "Releases are driven by the `version` field" to the end of that section) merged with `Development.md`'s `## Versions and releases` and `## The docs-site package` sections, which move here and are removed from `Development.md`.

- [ ] **Step 4: Merge build, test, and lint into `Development.md`**: tools, every `just` recipe bullet, markdownlint config, hooks (`.config/lefthook.yml`), adding a shipped, repo-local (`metadata.internal: true`), or CLI-installed (`skills-lock.json`) skill. Remove duplicates; fix stale lines (`just validate` no longer checks `docs-site/` against templates: it checks it holds only its four files; `just setup-skills` wording matches `AGENTS.md`).

- [ ] **Step 5: Write `Conventions.md`** from `## Repository conventions`, verbatim apart from links.

- [ ] **Step 6: Update links**: `Development.md` "Full conventions are in AGENTS.md" points to `Conventions.md`; `Repository-Layout.md` drops prose now in `Architecture.md` and lists `scripts/agents-top.ts` (added in Task 2) and the current `scripts/` files; `_Sidebar.md` Contributing lists Architecture, Development, Versions and releases, Conventions, Repository layout; `Home.md` table and `README.md` contributing links gain the three new pages.

- [ ] **Step 7: Lint**

Run: `bunx markdownlint-cli2 "docs/wiki/**/*.md" README.md`
Expected: `0 issues`.

- [ ] **Step 8: Commit**

```bash
git add docs/wiki README.md
git commit -m "docs(wiki): move repository instructions into the contributing pages (R-048)"
```

### Task 2: Index in `AGENTS.md` and the 3,000-character guard

**Files:**

- Create: `scripts/agents-top.ts`, `scripts/agents-top.test.ts`
- Modify: `scripts/validate.ts` (after the installed-section check, about line 307), `AGENTS.md` (everything above `<!-- pm-skills:start -->`), `.github/copilot-instructions.md`

**Interfaces:**

- Consumes: Task 1's page paths.
- Produces: `export const AGENTS_TOP_LIMIT = 3000;` `export function agentsTop(agents: string): string | null` (text before the start marker, `\r\n` normalised to `\n`; `null` without a marker); `export function agentsTopErrors(agents: string, exists: (repoPath: string) => boolean, required: string[]): string[]`.

- [ ] **Step 1: Write the failing tests** in `scripts/agents-top.test.ts` (`describe("agentsTopErrors")`):
  - `passes a short top part`: `"# A\n\nSee [Dev](docs/wiki/contributing/Development.md).\n\n<!-- pm-skills:start -->"` with `exists` true and `required = ["docs/wiki/contributing/Development.md"]` gives `[]`.
  - `fails over the limit`: a top part of 3,001 characters gives `["AGENTS.md: the part above the managed section is 3,001 characters (limit 3,000)"]`; 3,000 gives `[]`.
  - `counts CRLF as LF`: `"# A\r\n" + "x\r\n".repeat(1400) + "<!-- pm-skills:start -->"` (2,804 characters as LF, 4,205 as CRLF) with `required = []` gives `[]`.
  - `fails a missing link target`: `[X](docs/wiki/contributing/Nope.md)` with `exists` false for it gives `"AGENTS.md: links to missing docs/wiki/contributing/Nope.md"`.
  - `strips anchors`: `[H](docs/wiki/contributing/Development.md#hooks)` checks `exists("docs/wiki/contributing/Development.md")`.
  - `ignores external links`: `https://x`, `mailto:a@b`, `#local` are never passed to `exists`.
  - `fails an unindexed page`: `required` holding `docs/wiki/contributing/Conventions.md`, not linked, gives `"AGENTS.md: the index does not link docs/wiki/contributing/Conventions.md"`.
  - `missing marker`: text without `<!-- pm-skills:start` gives `["AGENTS.md: no pm-skills start marker"]` and does not throw.

- [ ] **Step 2: Run them to fail**

Run: `bun test scripts/agents-top.test.ts`
Expected: FAIL, cannot find `./agents-top.ts`.

- [ ] **Step 3: Implement `scripts/agents-top.ts`** with the Interfaces signatures. Links are `](target)` matches; skip targets with a scheme (`/^[a-z]+:/i`) or starting with `#`; strip `#...`; strip a leading `./`. Numbers in messages use `toLocaleString("en-US")`.

- [ ] **Step 4: Run them to pass**

Run: `bun test scripts/agents-top.test.ts`
Expected: all pass.

- [ ] **Step 5: Wire into `validate.ts`**: after the installed-section check, `for (const e of agentsTopErrors(agents, (p) => existsSync(join(root, p)), contributing)) fail(e);` where `contributing` is every `docs/wiki/contributing/*.md` as a repo path. Comment cites ADR-021.

- [ ] **Step 6: Rewrite the `AGENTS.md` top part** per the spec's "What stays": `# Agent instructions`, the repository paragraph, `## Rules that always apply` (the six bullets in the spec), and `## Where things are` (table: File | Holds | Read when) linking the five pages plus `skills/pm-setup/references/AGENTS-section.md` (managed rules source) and `.config/lefthook.yml`. Change `.github/copilot-instructions.md` to say `AGENTS.md` is the entry point and indexes `docs/wiki/contributing/`.

- [ ] **Step 7: Validate**

Run: `just validate`
Expected: exit 0, no `AGENTS.md:` error.
Run: `bun -e "const a=(await Bun.file('AGENTS.md').text()).replace(/\r\n/g,'\n'); console.log(a.indexOf('<!-- pm-skills:start'))"`
Expected: a number ≤ 3000.

- [ ] **Step 8: Commit**

```bash
git add AGENTS.md .github/copilot-instructions.md scripts/agents-top.ts scripts/agents-top.test.ts scripts/validate.ts
git commit -m "docs(agents): index the contributing pages and cap the top part at 3,000 characters (R-048)"
```

### Task 3: Audit and verify

**Files:** none changed unless the audit finds a gap (then fix in the owning page and commit `docs(wiki): restore <topic> (R-048)`).

- [ ] **Step 1: Audit coverage**: for each paragraph and bullet in `../r048-old-top.md`, find its destination by a distinctive phrase with Grep over `docs/wiki/contributing/` and `AGENTS.md`. Expected: every one found once; restore any missing one.
- [ ] **Step 2: Full checks**

Run: `just lint-check`
Expected: exit 0.
Run: `just docs-check`
Expected: exit 0 (the site renders `AGENTS.md` and the wiki pages).

- [ ] **Step 3: Context report**

Run: `bun skills/pm-help/scripts/context.ts --root .`
Expected: the `always` line is about 3,900 tokens below 14,100 (the R-046 report), and lists no `AGENTS.md#Project structure and architecture` entry.

- [ ] **Step 4: Remove the audit file**: `Remove-Item ../r048-old-top.md`.
