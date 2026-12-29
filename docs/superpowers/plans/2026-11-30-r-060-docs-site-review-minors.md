# R-060 Docs-site Review Minors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the 17 numbered review findings in R-060's Note so `packages/pm-docs-site` carries no known minor defects.

**Architecture:** Five commits, one per spec group: docs and comments, shared helpers, board and accessibility, section headings, tests and timing. Only group 4 changes data flow: the records loader gains one entry per section (blank ones flagged) carrying rendered heading HTML.

**Tech Stack:** TypeScript, Bun test, Astro 7 content loaders, Starlight.

**Spec:** `docs/superpowers/specs/2026-11-30-r-060-docs-site-review-minors-design.md`

## Global Constraints

- TypeScript only; tests run with Bun (`bun test` in `packages/pm-docs-site`).
- ADRs followed: ADR-005, ADR-015, ADR-016, ADR-017. No new ADR.
- Export format unchanged: `schemaVersion` stays 6.
- The board's own query keys, their order, and ADR pages' Linked from keys do not change.
- A site with no non-blank section never looks up an empty collection.
- Commit subjects are lower case after the type (commitlint `subject-case`); never start a subject with `R-060`.
- Root `package.json` is `21.0.0-pre.18`; the `skills/` change needs `just bump prerelease` (to `21.0.0-pre.19`) in the same commit.
- `packages/pm-docs-site/package.json` is `0.1.0-pre.8`; bump it once to `0.1.0-pre.9` (Task 4).

## Won't fix

- Also noted (relative Markdown links in brief, inbox, and ADR sections resolve page-relative): needs its own design; parked as `planning/inbox/2026-11-30-1508-relative-links-in-record-sections.md`.

## Review Focus

- A heading holding an ID inside backticks (`` `R-012` ``): rendered as code, linked the same way the body links an ID in code (whatever `linkHtml` does today). Test in Task 4.
- An inbox or brief file whose every section is blank: headings still render with `None recorded.`, and the build shows no "does not exist or is empty" warning. Test in Task 4.
- A query with a repeated foreign key (`?tag=a&tag=b`) through `boardUrl`: both kept, in order. Test in Task 3.
- A board key given in different case (`?Owner=x`): treated as foreign and kept verbatim (URLSearchParams keys are case-sensitive). Test in Task 3.
- `stripComments` on a URL in a string (`'http://x'`): not cut as a comment. Test in Task 2.

---

### Task 1: Docs and comments (findings 1, 5, 10, 14)

**Files:**

- Modify: `packages/pm-docs-site/src/content.config.ts:30-31`
- Modify: `packages/pm-docs-site/README.md` (CLI section), `packages/pm-docs-site/lib/cli.ts` (header comment)
- Modify: `skills/pm-docs/references/pm-export/operation.md:202-203`
- Modify: `packages/pm-docs-site/src/routes/plan/inbox/[slug].astro:44`
- Test: the test that builds the fixture site and reads an inbox page (find with `rg "plan/inbox" packages/pm-docs-site/test`)

**Interfaces:** none.

- [x] **Step 1:** (1) Rewrite the `adrs:` comment: the collection stores planning.json's ADRs as exported; their sections are rendered once by `adr-sections` (ADR-015). Keep the "read only when the export has ADRs" sentence.
- [x] **Step 2:** (5) In the README CLI section and the `lib/cli.ts` header, state: options take `--flag value` or `--flag=value`; an unknown option is an error with exit 2; an empty value (`--title ''`) is an error. Check wording against `lib/cli-args.ts` behaviour.
- [x] **Step 3:** (10) Add `sections[]` to the `inbox[]` key list in `skills/pm-docs/references/pm-export/operation.md` (after `idea`), keeping the existing prose that describes it.
- [x] **Step 4: Write the failing test (14):** assert a built inbox page's meta description starts with an upper-case letter, e.g. `expect(description).toMatch(/^(Bug|Idea|Feature|Improvement|Question|Inspiration|Tech-debt) in the inbox, captured /)`.
- [x] **Step 5:** Run it; expect FAIL (`bug in the inbox`).
- [x] **Step 6:** Capitalise the first letter of `entry.kind ?? 'Idea'` in the description.
- [x] **Step 7:** Run the test; expect PASS.
- [x] **Step 8:** Run `just bump prerelease`; expect root `package.json` at `21.0.0-pre.19`. Run `just validate` and `bunx markdownlint-cli2 skills/pm-docs/references/pm-export/operation.md packages/pm-docs-site/README.md`; expect no errors.
- [x] **Step 9: Commit**

```bash
git add packages/pm-docs-site skills/pm-docs/references/pm-export/operation.md package.json
git commit -m "docs(pm-docs-site): correct stale comments, CLI options, and inbox key list"
```

### Task 2: Shared helpers (findings 4, 8, 9)

**Files:**

- Modify: `packages/pm-docs-site/src/loaders/sections.ts:49` (use `hasContent`)
- Modify: `packages/pm-docs-site/test/helpers.ts:87-113`
- Modify: `packages/pm-docs-site/test/island-imports.test.ts:46-53` (delete local `stripComments`, import from helpers)
- Test: `packages/pm-docs-site/test/helpers.test.ts`, `packages/pm-docs-site/test/records-loader.test.ts`

**Interfaces:**

- Produces: `export function stripComments(source: string): string` in `test/helpers.ts` (used by Task 5).
- Produces: `hasContent(markdown: string | null): markdown is string` from `src/loaders/adrs.ts` is the one non-empty-section predicate; `recordEntries` and `site-refs.ts` use it (Task 4 relies on this).

- [x] **Step 1: Write the failing tests** in `test/helpers.test.ts`:

```ts
it('stripComments keeps a comment after an apostrophe in JSX text out', () => {
 expect(stripComments("<p>Don't</p>\n// gone\nconst a = 1;")).toBe("<p>Don't</p>\n\nconst a = 1;");
});
it('stripComments keeps // inside a string', () => {
 expect(stripComments("const u = 'http://x'; // c")).toBe("const u = 'http://x'; \n");
});
```

- [x] **Step 2:** Run `bun test test/helpers.test.ts`; expect FAIL (`stripComments` not exported, then the apostrophe case fails).
- [x] **Step 3:** Export `stripComments`; a `'` or `"` string ends at an unescaped newline (JS single- and double-quoted strings cannot span lines), so an apostrophe in JSX text can swallow at most the rest of its line. Template literals still span lines.
- [x] **Step 4:** Replace the local `stripComments` in `test/island-imports.test.ts` with the import; run `bun test test/island-imports.test.ts test/helpers.test.ts`; expect PASS.
- [x] **Step 5:** (4) Add to `test/records-loader.test.ts` (or `adrs-loader.test.ts` if `recordEntries` is tested there): `expect(hasContent('  \n')).toBe(false)` and a `recordEntries` case where a whitespace-only section is treated as blank. Make `recordEntries` call `hasContent` instead of `markdown.trim() === ''`. Run; expect PASS. (This also covers finding 2's predicate half; Task 5 adds the loader-level test.)
- [x] **Step 6: Commit**

```bash
git add packages/pm-docs-site/src/loaders packages/pm-docs-site/test
git commit -m "refactor(pm-docs-site): one stripComments and one non-empty-section predicate"
```

### Task 3: Board and accessibility (findings 6, 7, 11, 12)

**Files:**

- Modify: `packages/pm-docs-site/src/lib/board.ts:151-161` (`boardUrl`)
- Modify: `packages/pm-docs-site/src/lib/references.ts:62`
- Modify: `packages/pm-docs-site/src/routes/plan/inbox.astro:47`
- Test: `test/board.test.ts`, `test/references.test.ts`, the built-inbox test from Task 1

**Interfaces:**

- Consumes: `BOARD_KEYS: readonly string[]` (`board.ts:145`), `boardQuery(state)`.
- Produces: `boardUrl(state, location)` signature unchanged.

- [x] **Step 1: Write the failing tests** in `test/board.test.ts`:

```ts
it('boardUrl keeps the query it does not own byte for byte and in order', () => {
 const state = parseBoardQuery('?owner=agent', []);
 expect(boardUrl(state, { pathname: '/plan/board/', search: '?flag&q=a%20b&owner=user&tag=a&tag=b&Owner=x', hash: '#c' }))
  .toBe('/plan/board/?flag&q=a%20b&tag=a&tag=b&Owner=x&owner=agent#c');
});
it('BOARD_KEYS equals the key list in PlanInteractions.astro', () => {
 const source = readFileSync(join(PACKAGE, 'src/components/PlanInteractions.astro'), 'utf8');
 const list = source.match(/\[((?:'[a-z]+',?\s*)+)\]\.some\(\(key\) => params\.has\(key\)\)/)?.[1];
 expect(list?.split(',').map((key) => key.trim().replace(/'/g, ''))).toEqual([...BOARD_KEYS]);
});
```

- [x] **Step 2:** Run `bun test test/board.test.ts`; expect the `boardUrl` test to FAIL (`flag=`, `a+b`) and the key-list test to PASS (it pins equality going forward).
- [x] **Step 3:** (6) Rewrite `boardUrl`: split `location.search` (without `?`) on `&`, drop empty segments and segments whose key (text before the first `=`, percent-decoded) is in `BOARD_KEYS`, keep the rest verbatim and in order, then append `boardQuery(state).slice(1)`.
- [x] **Step 4:** Run; expect PASS.
- [x] **Step 5:** (11) Test in `test/references.test.ts`: a brief with `id: 'R-012'`, `title: 'Invoice export'` has target label `'R-012 Invoice export'`; a brief with no ID keeps its title. Set `label: brief.id ? \`${brief.id} ${brief.title}\` : brief.title`. Run; expect PASS.
- [x] **Step 6:** (12) Add `aria-label={\`Open ${entry.title}\`}` to the inbox card link; in the built-inbox test assert each `Open` link has `aria-label="Open {title}"` for the fixture's entries. Run; expect PASS.
- [x] **Step 7: Commit**

```bash
git add packages/pm-docs-site/src packages/pm-docs-site/test
git commit -m "fix(pm-docs-site): keep foreign query text, name brief refs and inbox links"
```

### Task 4: Formatted, linked section headings (finding 13)

**Files:**

- Modify: `packages/pm-docs-site/src/loaders/sections.ts` (`RecordEntry`, `recordEntries`)
- Modify: `packages/pm-docs-site/src/loaders/records.ts` (`RecordSectionData`, render heading)
- Modify: `packages/pm-docs-site/src/lib/site-refs.ts:43-55`
- Modify: `packages/pm-docs-site/src/components/RecordSections.astro`
- Modify: `packages/pm-docs-site/src/routes/plan/briefs/[slug].astro:26-29`, `packages/pm-docs-site/src/routes/plan/inbox/[slug].astro:26-29`
- Modify: `packages/pm-docs-site/src/content.config.ts` (brief/inbox sections comment)
- Modify: `packages/pm-docs-site/package.json` (`0.1.0-pre.9`)
- Test: `test/records-loader.test.ts`, `test/references.test.ts` or the built-site test, `test/cli.test.ts`

**Interfaces:**

- Consumes: `hasContent` (Task 2), `renderSection`, `linkHtml(html, known)`.
- Produces: `RecordEntry` gains `blank: boolean`; `recordEntries` returns one entry for every section (blank included).
- Produces: `RecordSectionData = { record: string; index: number; heading: string; headingHtml: string; blank: boolean }`.
- Produces: `RecordSections` props `sections: { headingHtml: string; Content: (...) | null }[]`.

ADR-016 and ADR-017 constrain this task: sections stay in file order, rendered once by the site's processor, and Linked from keys come from that rendered HTML (as ADR-015 for ADRs).

- [x] **Step 1: Write the failing tests** in `test/records-loader.test.ts`:
  - `recordEntries` on sections `[{heading: 'Idea', markdown: 'x'}, {heading: 'Notes', markdown: '  \n'}]` returns two entries, the second `blank: true`.
  - The loader stores `headingHtml` for ``Links for `R-012` and *R-013*`` as inline HTML (no `<p>`) containing `<code>R-012</code>` and `<em>R-013</em>`, and a blank section's entry has no rendered body.
- [x] **Step 2:** Run `bun test test/records-loader.test.ts`; expect FAIL.
- [x] **Step 3:** Implement: `recordEntries` emits every section with `blank: !hasContent(markdown)`; the loader renders the heading with `context.renderMarkdown(heading)` and strips one wrapping `<p>…</p>` into `headingHtml`; it renders the body with `renderSection` only when not blank.
- [x] **Step 4:** Run; expect PASS.
- [x] **Step 5:** `site-refs.ts`: look up `brief-sections`/`inbox-sections` when any record has any section (the collection is then non-empty); collect keys from `linkHtml(entry.data.headingHtml, known)` and from `entry.rendered?.html`. Test: a brief whose only ID mention is in a heading appears in that ID's Linked from.
- [x] **Step 6:** Pages map each section to `{ headingHtml: entry.data.headingHtml, Content: entry.data.blank ? null : (await render(entry)).Content }`; `RecordSections` renders `<h2><LinkedHtml><Fragment set:html={headingHtml} /></LinkedHtml></h2>`.
- [x] **Step 7:** In the built-site test: a fixture brief or inbox heading with an ID renders an `<h2>` containing a link to that ID's page; an all-blank fixture record shows its headings and `None recorded.`. Add such sections to the fixture `packages/pm-docs-site/test/fixtures/planning.json` if none exist; run `just validate` (the fixture must validate against the schema).
- [x] **Step 8:** Update the brief/inbox sections comment in `src/content.config.ts`; set `packages/pm-docs-site/package.json` `version` to `0.1.0-pre.9`.
- [x] **Step 9:** Run `bun test` in `packages/pm-docs-site`; expect PASS.
- [x] **Step 10: Commit**

```bash
git add packages/pm-docs-site
git commit -m "feat(pm-docs-site): render brief and inbox section headings as linked markdown"
```

### Task 5: Tests and timing (findings 2, 3, 15, 16, 17)

**Files:**

- Modify: `test/adrs-loader.test.ts`, `test/cli.test.ts:35-60` and `:433-449`, `test/helpers.test.ts:23-30`, `test/hydration.test.ts`

**Interfaces:**

- Consumes: `stripComments` (Task 2), `scratchFixture(prefix)`, `CHECK`, `BUILD`, `runCli`.

- [x] **Step 1:** (2) In `test/adrs-loader.test.ts`, an ADR whose section is `'  \n'` produces no `adr-sections` entry for it. Run; expect PASS (pins behaviour).
- [x] **Step 2:** (3) In the `leaves out the pages of views that are off` test (`cli.test.ts:35`), widen the warning assertion to `/collection "(docs|i18n|adr-sections|brief-sections|inbox-sections)" does not exist or is empty/`. Run; expect PASS.
- [x] **Step 3:** (15) Give `peers architecture prints…` the `CHECK` timeout, and split `any other peers argument…` into two tests (`bare peers` and `unknown peers`), each one `runCli` under `CHECK`.
- [x] **Step 4:** (16) In `helpers.test.ts`, the timeout test builds a `scratchFixture('kill-')` site instead of the shared `test/fixtures/site`. Add a test that spawns the build with `Bun.spawn`, waits until the scratch site's `.astro` folder exists (poll, deadline under `BUILD`), kills the process, awaits exit, then `rmSync(dir, { recursive: true, force: true })` does not throw and the folder is gone.
- [x] **Step 5:** (17) In `hydration.test.ts`, match both `async function hydrated(` and `const hydrated = async (...) =>` bodies, and check `{ timeout: HYDRATED }` against `stripComments(body)`. Add unit cases: an arrow helper with the timeout passes; a helper whose only `HYDRATED` is in a comment fails the check function (extract the check into a small function in the test file so both cases run without browser specs).
- [x] **Step 6:** Run `bun test` in `packages/pm-docs-site`; expect PASS.
- [x] **Step 7: Commit**

```bash
git add packages/pm-docs-site/test
git commit -m "test(pm-docs-site): pin blank sections, empty collections, and child timeouts"
```

### Task 6: Verification

- [x] **Step 1:** `just package-test` — expect all tests, browser tests, and `demo-check` to pass.
- [x] **Step 2:** `just test` — expect pass.
- [x] **Step 3:** `just validate` — expect pass (versions, fixture against schema).
- [x] **Step 4:** `just lint-check` — expect pass.
- [x] **Step 5:** `just docs-check` — expect pass (the site builds on the changed package).
