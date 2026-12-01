# Roadmap

<!--
IDs are R-NNN, never reused. A new ID is the highest number in ROADMAP.md,
NOW.md, and LOG.md, plus 1. pm-next takes the first claimable item in Next:
Status ready or paused, Owner agent or both, every Depends on ID done.
Owner user items are done by the user and closed with pm-item done.
Position is the order of the item blocks: Next is the claim order; Later is
grouped by milestone in STRATEGY.md order. Move, add, and insert with
pm-item, pm-board, or pm-roadmap (rules: Roadmap order and edits).
-->

## Next

<!-- Ordered. Maximum is set in config.md. -->

### R-046 Upgrade, format, and git rules move to references

- Serves: V2
- Milestone: M6
- Owner: agent
- Done when: the managed section holds no `Version N` paragraphs, no file-format blocks, and no Committing PM state, Completion rides the branch, Feature branches, PM sync, Pull latest, or PM base bodies; `skills/pm-setup/references/upgrade.md`, `formats.md`, and `git.md` hold them; every `SKILL.md` that cites one names its file; `just validate` fails when a cited reference file is missing; the R-043 report's `always` line is at least 6,500 tokens lower than its baseline.
- Size: M
- Depends on: R-043
- Status: ready
- Brief: planning/briefs/2026-11-22-agent-context-tidy.md
- Note: Slice 2 of 5 from pm-shape 2026-11-24. A rules change; may stay on rules 21 while `main` is the unreleased `21.0.0-pre.N` line.

### R-048 Repository AGENTS.md top part into dedicated files

- Serves: V2
- Milestone: M6
- Owner: agent
- Done when: this repository's top part of `AGENTS.md` (before the managed section) is 3,000 characters or less and indexes the dedicated files that now hold its content; `just lint-check` and `just validate` pass.
- Size: S
- Depends on: none
- Status: ready
- Brief: planning/briefs/2026-11-22-agent-context-tidy.md
- Note: Slice 4 of 5 from pm-shape 2026-11-24. No `skills/` change, so no rules bump. The target folder is decided in design.

### R-047 Core rules file and a 15 KB managed section

- Serves: V2
- Milestone: M6
- Owner: agent
- Done when: the managed section is 15,000 characters or less and holds the skill table, the Non-interruption rules, Read before deciding, and a pointer index; `skills/pm-setup/references/rules.md` holds the remaining shared rules and each PM skill reads it once per session; `just validate` fails above 15,000 characters; `pm-help` diagnose reports a missing reference file.
- Size: M
- Depends on: R-046
- Status: ready
- Brief: planning/briefs/2026-11-22-agent-context-tidy.md
- Note: Slice 3 of 5 from pm-shape 2026-11-24. A rules change. From the 2026-12-01 strategy (bug, inbox 2026-11-27-1631, severity minor, from R-016 execute): Non-interruption rule 4 says to ask `<skill> is at <step>. When should pm-shape run?` when the user names `pm-shape` mid-workflow, while the `pm-shape` Guard and rule 5 say to park the idea with `pm-park` and reply in one line; make rule 4 name the `pm-shape` exception (rule 5 wins), or change the Guard to ask the rule-4 question. Reproduction: start a plan with `executing-plans`, then type `/pm-shape more pies`; every run. Evidence: `planning/research/2026-11-27-m3-rehearsal.md`, Probe V3b.

### R-062 Re-rehearse the guards after the context cut

- Serves: V2, V3
- Milestone: M6
- Owner: both
- Done when: a report in `planning/research/` shows the V2 probe (`pm-resume` names the active item, stage, and next action after `/clear`) and the V3b probe (`/pm-shape` typed during `executing-plans` parks the idea) of `planning/research/2026-11-27-m3-rehearsal.md` passing in a fresh session on the R-047 rules, or names each step that failed.
- Size: S
- Depends on: R-047
- Status: ready
- Note: From the 2026-12-01 strategy: tests bet B4 and assumption A7 (an agent follows a rule read from a `pm-setup` reference file as it follows the managed section). Carries M6's rehearsal exit criterion.

### R-049 Trim the largest SKILL.md files

- Serves: V2
- Milestone: M6
- Owner: agent
- Done when: `pm-export`, `pm-docs-site`, `pm-setup`, `pm-help`, and `pm-checkpoint` `SKILL.md` are each at least 30% smaller, with the moved modes in their `references/`; the R-043 report's `claim` and `checkpoint` lines are lower than after R-047; `just lint-check` passes.
- Size: M
- Depends on: R-047
- Status: ready
- Brief: planning/briefs/2026-11-22-agent-context-tidy.md
- Note: Slice 5 of 5 from pm-shape 2026-11-24. A rules change. Conflicts with R-041 and R-032 edits to the same skills.

## Later

<!-- Grouped by milestone where one is set. Same item format. -->

### R-053 Docs-site package: release 1.0.0

- Serves: V4
- Milestone: M5
- Owner: both
- Done when: `npm view @purview-dev/pm-docs-site version` returns `1.0.0`, the `pm-docs-site-v1.0.0` tag exists, and the package README holds complete user instructions for every view.
- Size: S
- Depends on: R-052
- Status: ready
- Brief: planning/briefs/2026-11-17-docs-site-package.md
- Note: From the 2026-11-25 review (inbox 2026-11-23-1525, user, R-013 design). Not stable until it contains everything, with complete instructions (user, 2026-11-23). Release `@purview-dev/pm-docs-site` 1.0.0 once R-013, R-045 Docs-site package: architecture view, and the brief and inbox pages, and research items are done (S, both). This replaces the brief's 2026-11-18 answer that R-013 releases 1.0.0; R-013 publishes 0.1.0-pre.4 instead. The research reports item is being shaped (inbox 2026-11-23-1525-docs-site-package-research.md); add its ID to `Depends on` when pm-shape creates it.

### R-064 Docs-site package: R-060 minors and record links

- Serves: V4
- Milestone: M5
- Owner: agent
- Done when: a relative Markdown link in a brief or inbox section on its docs-site page opens the linked record's page or the file in the repository, with a package test for each; the five R-060 minors below are fixed; `just package-test` and `just docs-check` pass.
- Size: M
- Depends on: none
- Status: ready
- Note: From the 2026-12-01 strategy. (a) Bug, inbox 2026-11-30-1508, severity minor, from R-060 design: a relative Markdown link in a brief or inbox section resolves page-relative, as on ADR pages, and goes nowhere; the fix needs its own design: map links to PM records to their site pages, or add a repository URL option the site lacks today (from the R-052 review, inbox 2026-11-26-1855). (b) Inbox 2026-11-30-1645, R-060 final review, in `packages/pm-docs-site`: (1) `boardUrl`'s JSDoc sits orphaned above `queryKey` (`src/lib/board.ts:147-151`). (2) The `stripComments` docstring in `test/helpers.ts` reads `A ' or "" string`. (3) A double blank line at `src/loaders/adrs.ts:35-36`, and `test/helpers.test.ts`, `test/integration.test.ts`, `test/records-loader.test.ts` lack a final newline. (4) `hydratedBody` in `test/hydration.test.ts` matches only a column-0 `const hydrated = async (...) =>` arrow. (5) The kill-after-start test in `test/helpers.test.ts` calls `rmSync` without `maxRetries`, so a Windows EBUSY after the kill can flake it.

### R-030 Pre-push runs fast checks only

- Serves: V4
- Owner: agent
- Done when: the lefthook pre-push hook no longer runs `package-test`, finishes offline in under 15 seconds, and CI still runs `just package-test` on every pull request.
- Size: S
- Depends on: none
- Status: ready
- Note: From the 2026-11-20 review (question, decided: CI-only package-test). R-008 added `package-test` to `just lint-check`, which the lefthook pre-push hook runs. It adds two Astro builds, a pack, and a networked `bun install` to every push: about 40 to 60 seconds, and a push fails offline. Files: `justfile`, `.config/lefthook.yml`.

### R-024 Self-contained aspire module test example

- Serves: V4
- Owner: agent
- Done when: the TUnit example in `skills/pm-docs-site/templates/aspire/MODULE.md` defines `BuildAsync` and `Named`, includes `using Aspire.Hosting;`, and says when to use the literal `"docs"` instead of `Resources.DocsSite`.
- Size: S
- Depends on: none
- Status: ready
- Note: From R-004 execute (2026-11-17): verifying R-004 needed `using Aspire.Hosting;` for `DistributedApplicationExecutionContext` and the literal `"docs"`, because a test project reaches `Resources.DocsSite` only when the constant is visible to it. Spec: `docs/superpowers/specs/2026-11-17-aspire-module-verification.md`.

### R-032 pm-checkpoint and pm-lint Note follow-ups

- Serves: V2
- Owner: agent
- Done when: `pm-checkpoint` `switch` restores `Note` from the claim commit when `NOW.md` lacks one, the `now/fields` rule text says "an optional Note after Revisits", a `lint.test.ts` case fails a `Note` without the five item fields, and `just lint-check` passes.
- Size: M
- Depends on: none
- Status: ready
- Note: From the 2026-11-20 review; R-026 final-review minors, a rules bump. (1) `skills/pm-lint/scripts/structure.ts` comment on `NOW_NOTE` says "rules 22"; the change shipped on rules 21 (21.0.0-pre.2). (2) The R-026 spec (design item 6) and plan (Task 3) still describe `just bump major` to rules 22; add a superseded line. (3) The `now/fields` rule text in `rules.md`, `rules.ts`, and the `checkNow` message says "and then an optional Note", readable as after `Started`; say "an optional Note after Revisits". (4) `pm-checkpoint` `switch` recovery runs only when `Serves`/`Size` are missing and never restores `Note`, so an item claimed under 21.0.0-pre.1 switches back without it; also restore `Note` from the claim-commit block. (5) `pm-next` steps 3 and 5 can each hold a `Note:`, but step 7 joins "a held note" in the singular; state the order for two. (6) A blank `- Note:` on an item: say "a non-empty Note" in `pm-next` step 7 and `pm-rejoin` step 3. (7) No test pins that a `Note` without the five item fields fails `now/fields`. From the 2026-11-22 review (inbox 2026-11-22-1425): (8) `expandTargets` in `skills/pm-lint/scripts/lint.ts` (added in `981977a`) expands a folder argument one level only, so `check planning/` misses `inbox/`, `briefs/`, and `decisions/` files; recurse, and test it. (9) No test covers `--staged` with a folder argument. (10) Cosmetic: ADR-001's Alternatives row says ADRs are "exported" (quoted from the spec), and the `pm-init` template row keeps "(new project only)" inside the code span because `scripts/validate.ts` parses it. From the 2026-11-26 review (bug, inbox 2026-11-26-0300, severity minor, from R-036 execute): (11) `pm-checkpoint switch` run on an item branch writes NOW.md and ROADMAP.md, then the PM commit's recommended option `Switch to main and commit` fails: `git switch` refuses because NOW.md and ROADMAP.md differ between the item branch and main. Reproduction: the M4 rehearsal re-run (`planning/research/2026-11-26-m4-rehearsal.md`, Skill defects found); claim an item on its branch, stage it to plan, run `pm-checkpoint switch`, accept the recommended option. Every run. From the 2026-11-27 review (inbox 2026-11-25-1605, R-055 final review): (12) `engineering/values` and `engineering/decision-current` messages name a technology headed `### EP-001 Bun` as `EP-001`, because `checkEngineeringValues` uses `block.id || block.title`; use `block.name` for Technology blocks. (13) The `engineering/removed` message says "A removed entry is", while the rule text now says "A removed line is". (14) The `pm-engineering` view recommends `change <entry> Decision <ADR-MMM>` with the immediate successor, not the end of the `superseded by` chain that step 1 now follows; a deprecated chain end has no ADR to suggest. (15) The "orders technology with English collation" test passes on an English-locale host without the `"en"` argument; add a case where code-point order and English collation differ. (16) `pm-engineering` step 4 (`change`) does not name the Challenge protocol checks that the managed section now says apply to it.

### R-063 PM sync and setup review minors

- Serves: V1, V2
- Owner: agent
- Done when: `pm-setup` on an `already current` install registers a missing `planning.json` merge driver and `branch.<PM branch>.mergeOptions`; each R-051 and R-059 minor below is fixed or has a one-line won't-fix reason in the item's plan; `just test` and `just validate` pass.
- Size: S
- Depends on: none
- Status: ready
- Note: From the 2026-12-01 strategy. (a) Bug, inbox 2026-11-30-1427, severity minor, from R-059 design: `pm-setup` Step 4 stops on an `already current` install, so Step 5, item 6 (register the planning.json merge driver and `branch.<PM branch>.mergeOptions`) never runs; an install that reached rules 21 before the driver was added within the 21 prerelease line never gets it. It writes, so R-059 (read-only checks) does not cover it. (b) Inbox 2026-12-01-1053, R-051 final review, `skills/pm-next/scripts/sync.ts`: (1) `refreshFromTree` creates its temp folder outside the `try` and removes it in `finally`; a Windows EBUSY on `rmSync` throws after `branch -f`, so `pull` reports a failure for a carry that landed. (2) The export's `source.head` is the pre-refresh carry SHA, which no branch reaches; use `<remote>/<PM branch>` and update ADR-019. (3) The plan-path regex in `refreshFromTree` keeps backticks and can match the NOW.md comment template, so the carried export can get `plan: null`. (4) The `; run pm-export` note shows when the repository has no `planning.json`. (5) The autocrlf test commits with `autocrlf=true` already set; there is no test for a CRLF blob pulled under `autocrlf=true`, or for autocrlf with the scratch copy. (6) Non-interruption rule 6's PM sync command list omits `read-tree`, `update-index`, `write-tree` on a scratch index, and `add`. (c) Inbox 2026-11-30-1446, R-059 final review: (1) `scripts/validate.ts`: the pm-setup plan Note pin checks only the first of its three forms (`- Note: <Existing ADRs in <folder>`), so losing the `After pm-init` form or `| none` passes. (2) `scripts/skill-counts.ts`: nothing ties `roles` to the capture groups; a pattern with a new group prints `(undefined)`; use `as const` tuples or a test that `roles.length` equals the group count. (3) `scripts/validate.ts:94-95` comment wording differs from the plan's `(R-057, R-059)`. A rules change (rule 6 and `pm-setup`); conflicts with R-046 and R-047 edits to the managed section, so it waits in Later.

### R-065 pm-engineering import review minors

- Serves: V5
- Owner: agent
- Done when: `skills/pm-engineering/SKILL.md` step 7 (import) fixes each of the five minors below or gives a one-line won't-fix reason in the item's plan, and `just lint-check` passes.
- Size: S
- Depends on: none
- Status: ready
- Note: From the 2026-12-01 strategy (inbox 2026-11-30-1342, R-061 final review): (1) the entry multi-selects drop the `Explain <ID>` escape, which departs from Asking the user, and fit-question `Explain` should read the source `ENGINEERING.md`; (2) the base for resolving paths is not stated (local `Source` against the main worktree root, `<path>` against the cwd), and the `Source`-based skip in 7.3 does not resolve paths; (3) a dangling `ADR-NNN` mention in entry text with no source file has no defined handling (stop, or map to `<repo> ADR-NNN`); (4) import skips `add`'s ADR-contradiction search and Challenge checks 1, 2, and 5; (5) singular wording (`Import 1 entries`, `Write 1 entries`). A rules change.
