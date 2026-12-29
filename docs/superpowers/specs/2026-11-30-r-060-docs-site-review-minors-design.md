# R-060 Docs-site package: review minors after R-042 — design

- Item: R-060 (serves V4, milestone M5 Docs-site package 1.0.0)
- Branch: `feat/r-060-docs-site-package-review-minors-after-r-042`
- Source: the 17 numbered findings in the item's `Note` (`planning/NOW.md`)
- ADRs followed: ADR-005, ADR-015, ADR-016, ADR-017. No new ADR.

## Intent

Clear the review minors left after R-042, R-052, R-056, and R-058 so the
package moves towards 1.0.0 without known small defects. The reviews have
already settled that each finding is a defect; this design only decides how
far the fixes go and how they are organised.

## Goals

- Every numbered finding is fixed, or has a one-line won't-fix reason in
  the plan.
- `just package-test` passes. `just test` and `just validate` pass, because
  finding (10) touches `skills/`.

## Non-goals

- Relative Markdown links in brief, inbox, and ADR sections (the Note's
  "Also noted"). They resolve page-relative and go nowhere, but a fix needs
  its own design (map to site pages, or a repository URL option the site
  lacks today). Won't fix in R-060; it is parked as its own inbox file.
- No new views, options, or export format change (`schemaVersion` stays 6).

## Anti-goals

- A fix that changes the board's own query keys, their order, or the
  Linked from keys of ADR pages.
- A heading fix that makes blank sections disappear or breaks the
  empty-collection guarantee that finding (3) tests.

## Approaches

| Approach | Trade-off | Outcome |
| --- | --- | --- |
| One pass grouped by area, one commit per group | Edits each file once; the `skills/` change and its bump stay together | Chosen by the user |
| One commit per finding | Cleanest history; 17 commits and repeated edits to `test/helpers.ts` and `src/lib/board.ts` | Rejected |
| Split into separate items | Separate pull requests and claims for about a day's work | Rejected (the user started R-060 as is) |

For (13): format and link (chosen by the user), over linking IDs only
(leaves inline Markdown literal) and won't fix.

## Groups

1. **Docs and comments:** (1) the `adrs:` comment in
   `src/content.config.ts` names `adr-sections` as where sections render
   (ADR-015). (5) the README CLI section and the `lib/cli.ts` header
   describe `--flag=value`, the unknown-option error, and that an empty
   value (`--title ''`) is an error. (10) the `inbox[]` key list in
   `skills/pm-docs/references/pm-export/operation.md` includes `sections[]`; then
   `just bump prerelease`. (14) the inbox page description in
   `src/routes/plan/inbox/[slug].astro` starts with a capital
   (`Bug in the inbox`, `Idea in the inbox`).
2. **Shared helpers:** (4) one exported non-empty-section predicate beside
   `hasContent` in `src/loaders/adrs.ts`, used by `src/lib/site-refs.ts`
   instead of its inline `trim() !== ''`. (8, 9) one `stripComments` in
   `test/helpers.ts`, used by `test/island-imports.test.ts`, that does not
   treat an apostrophe in JSX text as a string quote.
3. **Board and accessibility:** (6) `boardUrl` in `src/lib/board.ts`
   keeps the query text it does not own byte for byte (`?flag` stays
   `?flag`, `%20` stays `%20`) and in its original order; only the board's
   keys are removed and re-added. (7) a test keeps `BOARD_KEYS` equal to
   the key list in `src/components/PlanInteractions.astro` (or that list
   is generated from `BOARD_KEYS`; builder's call). (11) a brief appears
   in Linked from as `<ID> <title>` when it has an ID, as its page title
   does (`src/lib/references.ts`). (12) each inbox card's `Open` link in
   `src/routes/plan/inbox.astro` has an `aria-label` naming the entry.
4. **Headings (13):** brief and inbox section headings are rendered with
   the site's own Markdown processor (inline only, no wrapping `<p>`) and
   their IDs linked like the body, via `LinkedHtml`. Heading keys count
   for Linked from, as the body's do (ADR-015, ADR-017). A blank section
   keeps its formatted heading and `None recorded.`. The builder chooses
   where the heading HTML is produced (records loader data, or a heading
   entry), provided the empty-collection guarantee holds: a site with no
   non-blank section still never looks up an empty collection.
5. **Tests and timing:** (2) a test pins a whitespace-only section as
   blank. (3) the Decisions-view-off integration test asserts no "does
   not exist or is empty" warning for `adr-sections`. (15) the `peers`
   tests in `test/cli.test.ts` give each `runCli` its own test timeout
   above its child limit, so a hung child reports its output. (16)
   `test/helpers.test.ts` kills a build after Astro has started and checks
   the part-built scratch folder is removable (Windows), and uses
   `scratchFixture` instead of the shared `test/fixtures/site`. (17)
   `test/hydration.test.ts` detects an arrow-function `hydrated` and
   ignores `HYDRATED` that appears only in a comment.

## Constraints

- TypeScript only; tests run with Bun. Views stay React islands where they
  are islands.
- Each group is a commit that passes `just package-test` on its own; group
  1's commit includes the prerelease bump.
- A package source change bumps `packages/pm-docs-site/package.json` as a
  prerelease once in the item (builder's call on which commit), so the
  publish workflow ships it.

## Left to the builder

- Order of groups, test names, and exact wording of comments and docs.
- Whether (7) is a test or a single source of truth.
- Where (13)'s heading HTML is produced, within the constraint above.
