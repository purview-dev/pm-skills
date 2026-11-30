# Now

<!--
Edited only by pm-* skills. PM state lives in the main worktree; a completion
record may be written in the worktree that holds the item's branch.
Fields are fixed. When idle, every field except Status is empty.
Status: idle | active
Stage: design | plan | execute | finish
Session: <branch> (worktree <path>, optional)
Brief: optional; the item's brief, if it has one
Milestone: optional; the item's milestone while it is active
-->

- Status: active
- Item: R-060 Docs-site package: review minors after R-042
- Session: feat/r-060-docs-site-package-review-minors-after-r-042
- Stage: execute
- Brief:
- Milestone: M5
- Serves: V4
- Owner: agent
- Size: M
- Depends on: none
- Revisits:
- Note: From the 2026-11-27 review; review minors in `packages/pm-docs-site`. R-058 (inbox 2026-11-26-1412): (1) the comment above `adrs:` in `src/content.config.ts` still says the sections are rendered there (ADR-015 moved rendering to `adr-sections`). (2) No test pins a whitespace-only section as blank (`hasContent('  \n')` in `src/loaders/adrs.ts`); the fixture's empty section is `""`. (3) The Decisions-view-off integration test does not assert the build skips the empty `adr-sections` collection (no "does not exist or is empty" warning). (4) `src/lib/site-refs.ts` repeats the loader's non-empty-section predicate inline; export one predicate beside `hasContent`. R-042 final review (2026-11-27): (5) the README CLI section and the `lib/cli.ts` header do not describe `--flag=value`, the unknown-option error, or that an empty value such as `--title ''` is now an error. (6) `boardUrl` in `src/lib/board.ts` re-encodes and reorders the query keys the board does not own (`?flag` becomes `?flag=`, `%20` becomes `+`). (7) `BOARD_KEYS` in `src/lib/board.ts` and the inline key list in `src/components/PlanInteractions.astro` have no test keeping them equal. (8) `stripComments` in `test/helpers.ts` treats an apostrophe in JSX text as a quote, as it does a regex literal. (9) `test/helpers.ts` and `test/island-imports.test.ts` each define a `stripComments`. R-052 (inbox 2026-11-26-1855): (10) `skills/pm-export/SKILL.md` field map: the `inbox[]` key list omits `sections[]` (the prose after it describes it); a `skills/` change, so `just bump prerelease`. (11) `src/lib/references.ts`: a brief page appears in Linked from as its title only ("Invoice export"), while its page title and feature and ADR pages use `<ID> <title>`. (12) `src/routes/plan/inbox.astro`: every card's `Open` link has the same accessible name; add an `aria-label` naming the entry. (13) `src/components/RecordSections.astro`: section headings render as raw text, so inline Markdown or an ID in a heading is neither formatted nor linked. (14) `src/routes/plan/inbox/[slug].astro`: the description starts lower case ("bug in the inbox"). Also noted: a relative Markdown link in a brief or inbox section resolves page-relative, as on ADR pages, and goes nowhere. R-056 (inbox 2026-11-27-0000): (15) `test/cli.test.ts` `peers` tests: two `runCli` calls with 50000ms child limits under one 60000ms `CHECK` test, and one under bun's 5000ms default, so a hung child there is killed by bun without its output. (16) `test/helpers.test.ts` kills a build after 50ms, before Astro loads, so no test shows a part-built scratch folder is removable after a kill on Windows; it also builds the shared `test/fixtures/site` that `cli.test.ts` builds, where a `scratchFixture` would keep them apart. (17) `test/hydration.test.ts` misses an arrow-function `hydrated` and accepts `HYDRATED` written only in a comment. 2026-11-30: Started as is without a brief and outside the recorded focus (M3 Verified lifecycle guards, done 2026-11-27); the 17 findings listed here stand in for a brief.
- Spec: docs/superpowers/specs/2026-11-30-r-060-docs-site-review-minors-design.md
- Plan: docs/superpowers/plans/2026-11-30-r-060-docs-site-review-minors.md
- Started: 2026-11-30

## Done when

- each finding listed in this Note is fixed or has a one-line won't-fix reason in the item's plan, and `just package-test` passes.

## Checkpoint

<!--
Active example:

- Status: active
- Item: R-007 Tenant billing
- Session: feat/r-007-tenant-billing (worktree ../saas-r-007)
- Stage: execute
- Brief: planning/briefs/R-007-tenant-billing.md
- Milestone: M1
- Spec: docs/superpowers/specs/<file>.md
- Plan: docs/superpowers/plans/<file>.md
- Started: 2026-10-29

## Done when

- <observable check>

## Checkpoint 2026-10-29 14:55

- Stopped at: <last completed step>
- Next action: <one action>
- Start with: <exact command or file path>
- Decisions: <decisions made since the last checkpoint, with reasons | none>
- Context: <facts the next session needs that are not in the spec or plan | none>
- Open question: <only if blocking>
-->
