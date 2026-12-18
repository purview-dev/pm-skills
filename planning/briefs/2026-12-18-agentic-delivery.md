# Agentic delivery: lanes, landing, and an opt-in autopilot

- Status: on roadmap (R-066, R-067, R-068, R-069, R-070, R-071, R-072, R-073, R-074, R-075), active
- Origin: user request
- Updated: 2026-12-18

## Problem

- In a consuming repository, the pm-* lifecycle delivers much more slowly than SpecKit or similar: every item pays a large fixed cost, and a human must act at every stage boundary (answer 2026-12-18).
- Who has it: a solo developer, or a very small team, building with AI coding agents in a repository that installs these skills (the `VISION.md` customer). Hosts in use: GitHub and Azure DevOps (answer 2026-12-18).
- Outcome that shows it worked: with the opt-in agentic mode on, a ready item goes from claim to a merged pull request, `main` synced, and the next item claimed, with no human action unless a stop condition applies; an S item carries about 4 commits instead of about 14.

## Who and evidence

- This repository's history is the only usage record, and it runs the shipped lifecycle on itself. PRs #46 to #75 (measured 2026-12-18 with `gh pr view`): 14 commits per PR on average, about 9 of them process commits (claim, stage moves, spec, plan, plan lint, ticks, bump, close); hands-on work median about 1.5 hours; close to PR opened 0.3 to 0.7 hours (the finish step waits for a human choice); PR opened to merged median about 5 minutes (CI 2 to 3 minutes); merge to next claim 0 to 65 hours (a human must clear the session and run `pm-next`).
- Repository-only overhead, excluded from the consumer analysis: the rules-version bump, `pm-setup`, and upgrade note for every `skills/` change; Markdown lint commits for plans; this repository's Playwright CI.
- Shipped gates: `skills/pm-checkpoint/references/done.md` ends with "Start a new session (/new or /clear) before pm-next"; `skills/pm-setup/references/context.md` says one item per context; `pm-next` runs "only when the user asks"; `skills/pm-setup/references/commit.md` says "PM skills never push"; `skills/pm-setup/references/workflow.md` rule 6 forbids push and merge; `skills/pm-setup/references/branch.md` rule 5 keeps the session on a pending pull request; the default finish skill, `superpowers:finishing-a-development-branch`, offers four options and stops at the PR.
- Design is asked twice: `pm-shape` writes the brief, then `superpowers:brainstorming` interviews again and its `HARD-GATE` (`.agents/skills/brainstorming/SKILL.md:269`) requires human approval of a design doc; a handoff instruction cannot lift it. Its own exception (lines 38 to 40, 276) lifts the gate when the user opted out of the questions, which depends on wording that changes between Superpowers versions.
- One process for every size: 46 specs (average 8 KB) and 45 plans (average 15 KB) for 300 to 800 line changes; `subagent-driven-development` runs a task review per task and a final review; L items must be split, and each part pays the full cost.
- Review minors become new items: `done.md` "Deferred review findings" parks them; about 25% of PRs #46 to #75 were review follow-ups (R-042, R-051, R-055, R-060, #74).
- Parts already in place: `pm-next` cuts a new item branch from the **PM base** while a pull request is pending (pipelining); `skills/pm-next/scripts/sync.ts pull` syncs the PM branch after a merge commit, squash, or rebase (ADR-004, ADR-019).
- Repository settings here allow auto-merge but `main` has no branch protection, so `gh pr merge --auto` alone would not wait for CI; consumers' protection is unknown.
- Context budget: `bun skills/pm-help/scripts/context.ts --root .` (2026-12-18) gives `always` 2,600 (budget 2,600 here, 2,100 installed), with the managed section 2,100; the installed section is 7,941 characters (cap 15,000). Each new skill row adds about 100 tokens to every session, so a new shipped skill breaks the 2,100 installed budget unless rows are trimmed or the budget is raised with a measured number in a `Version N` note. `claim` is 43,600 before design starts here.
- Overlap: inbox `planning/inbox/2026-11-30-1630-always-push-and-create-pr.md` (user, 2026-11-30) asks for a config to always push and create the PR. Related but separate: `planning/inbox/2026-12-01-1642-scoped-validation-with-full-threshold.md`.
- Fit: no `V` line in `VISION.md` covers delivery speed or autonomous delivery; the closest are V2 (resume from `planning/` alone) and V3 (Non-interruption rules). Current focus is M6 Lean agent context. Not in `LOG.md` `## Dropped` (the dropped GitHub issue and Project sync brief is about capture, not delivery), `Out of scope`, or `Not doing`.
- ADRs touched: ADR-004 The PM branch never keeps delivered commits and ADR-019 PM sync refreshes the export from a scratch copy (landing reuses PM sync); ADR-022, ADR-023, ADR-025 (rules files and the managed section, which new rows grow). None contradicted.

## Original idea

This set of skills seems to iterate much slower - i.e. deliver something at the end - than say SpecKit or similar.

Analyse the entire process, repository, and skills. Understand how to ensure we can iterate on features faster, and automate the PR, wait for success, merge, pull, switch to main/ other branch, and continue to enable a fully agentic flow

## Proposal

- **Landing (finish step):** push, open the pull request, monitor it, set auto-complete (Azure DevOps) or auto-merge (GitHub) where branch policy allows, otherwise wait for checks and merge; on a failed check, fix in place up to a set number of attempts, then pause; after the merge, run PM sync, delete the local branch, and continue. Configured in a `## Landing` section of `config.md`.
- **Lanes by kind and size:** bug (the reproduction is the spec, a failing test first), S (no design or plan), M (short spec, plan, inline execution with one final review), L as one item and one pull request (opt-in), and related S items bundled into one pull request. Lanes are rows in the Handoffs table.
- **Design once:** `pm-shape` writes a `## Design` section the human approves at shaping time, and an item with a complete brief skips the design stage; in agentic mode an item without a brief is shaped by the agent, with each choice recorded as an assumption and a proposed ADR.
- **Opt-in agentic mode:** a driver runs the agent once per item in a fresh context (no `/new` or `/clear`), until a stop condition: L when not allowed, CI still failing after the fix attempts, required human review, milestone complete, review due, or a user-owned item. One new shipped skill, `pm-ship`, holds both landing (`land`) and the loop (`auto`); there is no separate design skill (answer 2026-12-18).
- **Less ceremony:** stage moves ride the next commit; `Review minors: fix | park`, default `fix` in the same pull request, only out-of-scope findings parked and batched; `pm-setup` detects the host, CLI sign-in, and branch protection, asks the autonomy level once, and writes `## Landing` and `## Autonomy`, including whether agent-shaped items may merge without review (`Agent-shaped merge: review | auto`, the user's choice, default `review`).

## Alternatives considered

| Option | Effort | Main benefit | Main cost |
| --- | --- | --- | --- |
| A. Do nothing | none | No rules change | Every item keeps about 9 process commits and 4 to 5 human gates in every consumer |
| B. Smallest: landing step only (push, PR, monitor, auto-merge or auto-complete, sync) | M | Removes the close-to-PR and PR-to-merge waits on GitHub and Azure DevOps | The design gate, the `/clear` gate, and the per-size cost stay |
| C. Full idea as proposed: landing, lanes, design once, agentic mode, less ceremony (**recommended**) | L, sliced | A ready item reaches a merged PR unattended; S items lose design and plan | Several rules bumps; new config sections; context budget pressure from new skill rows |
| D. Fork or edit Superpowers to remove its gates | M | Keeps the current Handoffs table | Breaks framework neutrality; every Superpowers upgrade overwrites it |
| E. Rely on brainstorming's own opt-out exception | S | No new design skill | Depends on wording that changes between Superpowers versions; not reliable unattended |

Strongest argument against C: unattended merges move the human check from design approval to PR review, and an agent-shaped item can merge a design nobody approved when auto-merge is on.

## Challenges and answers

- 2026-12-18 Gate bypass. The Superpowers `HARD-GATE` binds only inside `brainstorming`; route around it through the Handoffs table (lanes, shaped items skip design, agent shaping in agentic mode) rather than its opt-out or a fork. Answer: user asked whether it can be bypassed; recommended routing around it (options D and E rejected).
- 2026-12-18 Fit. No `V` line covers agentic delivery, and the focus is M6 Lean agent context. Answer: add the items to Later now, serving V2 and V3, then run `pm-strategy` to add a `V` line for agentic delivery and a milestone. SCOPE CHANGE: a new `V` line and milestone go through `pm-strategy`.
- 2026-12-18 Skill count. Three new skills (`pm-ship`, `pm-autopilot`, `pm-design`) add about 300 tokens to every session past the 2,100 installed budget. Answer: one skill, `pm-ship`, with `land` and `auto` modes; agent shaping in `pm-shape` writes the brief's `## Design`, so no `pm-design`. Reason: about 100 tokens instead of 300, and agent shaping already covers unshaped items.
- 2026-12-18 Agent-shaped merges. An agent-shaped item's design has no human approval, so auto-merge can land it unreviewed. Answer: a config option, the user's choice (`Agent-shaped merge: review | auto` in `## Landing`), default `review`.

## Ramifications

| Area | Effect | Mitigation |
| --- | --- | --- |
| Data and migrations | New `## Landing` and `## Autonomy` sections and per-lane Handoffs rows in `config.md`; briefs gain a `## Design` heading | `pm-setup` adds them on upgrade with interactive defaults; `pm-lint` rules and the `pm-init` template change in the same commits; missing sections mean today's behaviour |
| Security and privacy | The agent pushes and merges to the default branch; `gh` and `az` use the user's credentials | Opt-in; respects branch protection and required reviews; `Merge: manual` default; never bypasses policies |
| Performance | Each new skill row adds about 100 tokens to every session against the 2,100 installed budget | Fewest new skills; measure with `context.ts` and `scripts/performance.test.ts`; raise only with a measured `Version N` note |
| User experience | Fewer questions and no `/clear` in agentic mode; interactive mode unchanged | Autonomy level asked once in `pm-setup`; every stop names its reason and one next action |
| Operations and cost | Needs `gh` or `az` signed in; long consumer CI | `pm-setup` checks sign-in; wait in the background or pipeline the next item; GBP 0 |
| Maintenance | Two hosts to support; more rule text | Host commands isolated in one script with tests for each host |
| Dependencies | Reuses PM sync (ADR-004, ADR-019); edits `workflow.md` rule 6, `commit.md`, `branch.md`, `done.md`, `pm-next`, `pm-shape`, `pm-setup`; conflicts with R-049 Trim the largest SKILL.md files and R-063 PM sync and setup review minors on the same files | Order after R-049, or rebase |
| Reversibility | Reversible: `Autonomy: interactive` restores today's flow; config sections can be removed | |

## Done when

- R-075 Rehearse agentic delivery on GitHub and Azure DevOps writes its report in `planning/research/`, showing two ready S items going from claim to a merged pull request with `main` synced and no human action in agentic mode, on both hosts, or naming each step that failed.
- `just lint-check` passes, and the installed `always` line is within its budget or the budget is raised with the measured number in a `Version N` note.

## Size and slicing

L, sliced into 10 parts in dependency order. Serves V2 and V3 until `pm-strategy` adds a `V` line; no milestone yet. Owner `agent` except the rehearsal (`both`).

1. **R-066 Landing: pm-ship land on GitHub and Azure DevOps** (M, none). Push, open the PR, auto-merge or auto-complete where policy allows, else watch checks and merge; fix loop; PM sync and local branch delete after the merge.
2. **R-067 Review minors fixed in the same pull request** (S, none).
3. **R-068 Stage moves ride the next PM commit** (S, none).
4. **R-069 Delivery lanes by kind and size** (M, none).
5. **R-070 Design once: brief Design section and agent shaping** (M, none).
6. **R-071 pm-setup detects the host and asks the autonomy level** (M, R-066).
7. **R-072 L items as one item and one pull request** (S, R-069).
8. **R-073 Bundle related S items into one pull request** (M, R-069).
9. **R-074 Agentic mode: pm-ship auto loop** (M, R-066, R-069, R-070, R-071).
10. **R-075 Rehearse agentic delivery on GitHub and Azure DevOps** (S, both, R-074).

## Open questions

## Decision

- 2026-12-18 Added to Later as R-066 to R-075, then `pm-strategy` adds a `V` line for agentic delivery and a milestone. Why: the user decided the scope in this conversation (all five causes and all five proposals, hosts GitHub and Azure DevOps); no current `V` line covers it, so the strategy change goes through `pm-strategy`. Merged inbox `2026-11-30-1630-always-push-and-create-pr.md` into R-066.
