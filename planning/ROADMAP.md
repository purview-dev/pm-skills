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

### R-066 Landing: pm-ship land on GitHub and Azure DevOps

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: `skills/pm-ship/` has a `land` mode and `scripts/host.ts`; `bun test skills/pm-ship/` passes, with fake `gh` and `az` commands, for auto-merge (GitHub) or auto-complete (Azure DevOps) set when branch policy allows, checks watched then merged when it does not, a stop at `awaiting review` on a required review, a failed check fixed up to `Fix attempts` then paused, and, after a merge, `sync.ts pull` run and the local branch deleted; the finish row of the Handoffs table in the `pm-init` config template names `pm-ship`; `workflow.md` rule 6 names pm-ship's git and host commands; the README, managed section, `pm-setup` inventory, and `pm-help` tables list it; the installed `always` line is within budget or the budget is raised with the measured number in a `Version N` note; `just verify` passes.
- Size: M
- Depends on: none
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 1 of 10 from pm-shape 2026-12-18. Merges inbox 2026-11-30-1630 (user): config to always push the branch and create the PR instead of asking. Configured in a new `## Landing` section (host, merge `manual | after-checks`, merge method, wait `block | background | pipeline`, fix attempts). Without branch protection, `gh pr merge --auto` does not wait for CI, so watch checks on the client side then merge. Reuses PM sync (ADR-004, ADR-019). A rules change.

### R-069 Delivery lanes by kind and size

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: the Handoffs table in the `pm-init` config template has lane rows for bug, S, and M (L opt-in); `pm-next` picks the lane from the item's kind and size; an S or bug item goes from claim to execute with no spec or plan file, its `Done when` as the spec and, for a bug, its reproduction as a failing test first; an M item executes with `executing-plans` and one final review unless the table says otherwise; `pm-lint` checks the lane rows; `just verify` passes.
- Size: M
- Depends on: none
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 4 of 10 from pm-shape 2026-12-18. Routing around `superpowers:brainstorming` through the Handoffs table is how its HARD-GATE is avoided; never fork Superpowers. A rules change.

### R-070 Design once: brief Design section and agent shaping

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: the Brief format and its `pm-lint` rule allow an optional `## Design` heading; `pm-shape` writes it on a build or roadmap decision; `pm-next` hands an item whose brief has `## Design` and no open questions straight to the plan stage; `pm-shape` `agent` mode shapes an item without questions, writing each choice as an `Assumption:` line and each architecture decision as a proposed ADR; `just verify` passes.
- Size: M
- Depends on: none
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 5 of 10 from pm-shape 2026-12-18. Replaces the separate pm-design skill (user, 2026-12-18). A PM file format change (Brief) and a rules change.

### R-067 Review minors fixed in the same pull request

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: `Review minors: fix | park` is in the `pm-init` config template with `fix` as the default and a `pm-lint` config rule checks it; with `fix`, `skills/pm-checkpoint/references/done.md` runs one fix pass on the branch before the Completion record and parks only findings outside the item's scope, in one inbox file per item; `bun test skills/pm-checkpoint/` covers both values; `just verify` passes.
- Size: S
- Depends on: none
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 2 of 10 from pm-shape 2026-12-18. About 25% of PRs #46 to #75 were review follow-up items. A rules change.

### R-068 Stage moves ride the next PM commit

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: `pm-checkpoint` `stage` writes `NOW.md` without a commit and the next PM commit on the item branch carries it; the checkpoint contract test shows an item claimed and closed with no pause has two PM commits (claim and close); `pause` and `switch` still commit; `just verify` passes.
- Size: S
- Depends on: none
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 3 of 10 from pm-shape 2026-12-18. The written file survives compaction; the commit matters only before a branch move or session end. A rules change.

## Later

<!-- Grouped by milestone where one is set. Same item format. -->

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

### R-071 pm-setup detects the host and asks the autonomy level

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: `pm-setup` names the host (GitHub or Azure DevOps) from the remote, checks `gh auth status` or `az account show`, reads whether the default branch requires checks or reviews, asks the autonomy level once, and writes `## Landing` (host, merge, merge method, wait, fix attempts, `Agent-shaped merge: review | auto`, default `review`) and `## Autonomy` into `config.md`; `pm-lint` checks both sections; a missing section keeps today's interactive behaviour; `just verify` passes.
- Size: M
- Depends on: R-066
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 6 of 10 from pm-shape 2026-12-18. `Agent-shaped merge` is the user's choice (2026-12-18). Also print the commands to pre-approve in the agent's permission settings when autonomy is on. A rules change.

### R-072 L items as one item and one pull request

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: with `Allow L: yes` in `## Autonomy`, `pm-next` claims an L item without the split, its plan holds the tasks, and it ships as one pull request; with `Allow L: no` (the default), step 4 splits as today; `just verify` passes.
- Size: S
- Depends on: R-069
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 7 of 10 from pm-shape 2026-12-18. A rules change.

### R-073 Bundle related S items into one pull request

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: when `## Autonomy` allows bundles, `pm-next` claims up to the configured number of related S items (same milestone or `Affects`) onto one branch; `NOW.md` and `planning.json` represent the bundle; `pm-checkpoint` `done` writes one `## Done` line per item; `pm-lint` and `pm-export` tests cover a bundle; `just verify` passes.
- Size: M
- Depends on: R-069
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 8 of 10 from pm-shape 2026-12-18. Changes the one-item-in-NOW.md invariant (Shared definitions: Limits), so it is a PM file format change and an export format change: schema, example, field map, and `planning.ts` together. A rules change.

### R-074 Agentic mode: pm-ship auto loop

- Serves: V6
- Milestone: M7
- Owner: agent
- Done when: `pm-ship` `auto` runs the agent command from `## Autonomy` once per item in a fresh context until a stop condition (L not allowed, CI failing after the fix attempts, required review, milestone done, review due, user-owned item, nothing claimable), cutting the next item from the PM base while a pull request is pending; `done.md` omits the `/clear` action in agentic mode; agent-shaped items follow `Agent-shaped merge`; `bun test skills/pm-ship/` covers each stop with a fake agent command; `just verify` passes.
- Size: M
- Depends on: R-066, R-069, R-070, R-071
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 9 of 10 from pm-shape 2026-12-18. The agent command is configurable (for example `claude -p`), so the skill stays framework-neutral; the driver satisfies one item per context without a human. A rules change.

### R-075 Rehearse agentic delivery on GitHub and Azure DevOps

- Serves: V6
- Milestone: M7
- Owner: both
- Done when: a report in `planning/research/` shows, in a scratch GitHub repository and a scratch Azure DevOps repository with the skills installed (`npx skills add` and `pm-init`), two ready S items going from claim to a merged pull request, `main` synced, with no human action in agentic mode, and a required-review policy stopping at `awaiting review`, or names each step that failed.
- Size: S
- Depends on: R-074
- Status: ready
- Brief: planning/briefs/2026-12-18-agentic-delivery.md
- Note: Slice 10 of 10 from pm-shape 2026-12-18. Needs the user's Azure DevOps organisation and project for the scratch repository.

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
