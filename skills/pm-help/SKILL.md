---
name: pm-help
description: Use when the user asks for help with the pm-* skills, what a pm skill does, which pm skill to use, how the project-management workflow fits together, or what is missing or out of date in the project's PM setup. Explains the skills, checks the install and PM state for gaps, and recommends the next skill to run. Read-only.
---

# pm-help

Explain the `pm-*` skills and recommend which one to run now, based on
what is installed and what the PM state shows. Read-only: this skill never
writes files and never runs the skill it recommends without asking.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions, Asking the user, and
Communication contract; follow the Non-interruption rules in the pm-skills
section of the agent instructions file (`AGENTS.md` or `CLAUDE.md`), if
that section exists. PM root is its `PM state directory` setting (default
`planning/`).
In `explain` mode, read only the `rules.md` section the question is about,
unless this session has already read the whole file.

## Modes

| Mode | When | Effect |
| --- | --- | --- |
| `overview` | Default: "help", "what can the pm skills do", "what should I do" | Diagnose the setup, list the skills, recommend one |
| `explain <skill or topic>` | "What does pm-shape do?", "how do I park an idea?", "what is a brief?" | Explain one skill or concept |

## Guard

- If a workflow is active, only `explain` mode may run, and only from the
  skill guide below, without reading PM state. Answer in at most 5 lines,
  then resume the step in progress. For `overview`, apply
  Non-interruption rule 4.
- If the pm-skills section is missing from the agent instructions, still
  run: diagnosis check 1 reports it.

## Skill guide

Use this to explain skills. Keep each explanation to its row plus, when
asked, the skill's own `SKILL.md` steps.

| Skill | Use it when | Say for example | Writes |
| --- | --- | --- | --- |
| `pm-setup` | Assessing migration, installing or upgrading the skills and the rules in `AGENTS.md` or `CLAUDE.md` | "assess migration", "set up the pm skills" | The managed section only |
| `pm-analyse` | Analyse specification quality and impact | "pm-analyse" | User asks; review gate |
| `pm-verify` | Verify implementation and record evidence | "pm-verify" | Before tracked completion |
| `pm-debug` | Investigate defect root cause | "pm-debug" | User asks; execution substep |
| `pm-accept` | Conduct conversational acceptance | "pm-accept" | User asks; manual acceptance gate |
| `pm-specify` | Define and evolve a product specification; persist every decision | "pm-specify" | User asks; resume discovery |
| `pm-explore` | Build a reversible experiment, without delivery ceremony | "pm-explore" | User asks |
| `pm-design` | Design a claimed item against agreed requirements | "pm-design" | Design stage |
| `pm-plan` | Translate the design into verifiable tasks | "pm-plan" | Plan stage |
| `pm-execute` | Implement and verify the approved plan | "pm-execute" | Execute stage |
| `pm-init` | Starting project management in a repository, once | "initialise planning" | The PM root, `VISION.md`, a seeded roadmap |
| `pm-resume` | Starting a session, or after the context was compacted | "where was I?" | Nothing, except deleting `PAUSE.md` once its pause resumes |
| `pm-rejoin` | You lost the pm thread, a workflow is running that `NOW.md` does not record, or a session started mid-task | "where am I in the pm lifecycle?", "rejoin", "get back on track" | `NOW.md`, `ROADMAP.md` |
| `pm-next` | Nothing is active and you want to start the next item on its own feature branch | "start R-007", "claim R-007" | `NOW.md`, `ROADMAP.md` |
| `pm-park` | You or the agent have an idea, bug, question, or inspiration to remember, even mid-task | "park this: ...", "note that ..." | One inbox file |
| `pm-bug` | A bug to log with the facts a fix needs: symptom, expected and actual, reproduction, severity, evidence | "add a bug", "log a defect" | One inbox file with `Kind: bug`; a roadmap item if routed |
| `pm-risk` | A risk to note, even mid-task, or the risk register to see or manage: add, update, re-rate (RAG), review, mitigate, close, or remove one risk | "risk: the API may rate-limit us", "show the risks", "close RK-003" | `RISKS.md`; a roadmap item in `mitigate` |
| `pm-adr` | A technical decision to record, or the ADRs to see or check: new, supersede, accept, deprecate, view, check, import | "record an ADR for using Bun", "show the ADRs", "import docs/adr" | `decisions/ADR-NNN-<slug>.md` |
| `pm-engineering` | The technology in use and the principles work must follow: show, add, change, or remove one entry, or import entries and their ADRs from another pm-skills repository | "we use zod", "show the principles", "remove Jest", "import the engineering from ../api" | `ENGINEERING.md` |
| `pm-shape` | You want to brainstorm, discuss, or challenge one idea before committing to it | "let's think through dark mode" | A brief; a roadmap item if accepted |
| `pm-discover` | You want evidence from the code, history, or usage data, or an answer about how the product works today | "what should we fix next?", "is export used?" | A research report; inbox ideas |
| `pm-strategy` | Setting focus, milestones, bets, or the vision, or rebuilding the roadmap | "re-plan the roadmap" | `STRATEGY.md`, `VISION.md`, `ROADMAP.md` |
| `pm-purview` | A .NET project wants to know which Purview tools would help, or a new project is choosing its stack | "would Purview help here?" | A research report; roadmap items if accepted |
| `pm-checkpoint` | Stopping, pausing, switching items, suspending or resuming an operation, or finishing one (a finished item ends its context) | "pause", "stack this, I need to fix the build", "pop the stacked work", "R-007 is done" | `NOW.md`, `LOG.md`, `ROADMAP.md`, `STACK.md`, `ENGINEERING.md` |
| `pm-ship` | The item is closed and its branch should land: push, open the pull request, watch its checks, set auto-merge or auto-complete, merge, and sync `main` (GitHub, Azure DevOps) | "land it", "ship R-007", "merge the PR" | Code fix commits on the item branch only; no PM file |
| `pm-pause` | Stopping mid-task and continuing later from the exact step, with or without an active item (a shaping interview, a review, a question waiting for you) | "pause here", "save where we are, I'll pick this up tomorrow" | `PAUSE.md`; the active item's checkpoint in `NOW.md` |
| `pm-revise` | Work that is already built is not what you wanted, or a `Done when` check fails, including mid-workflow | "that's not right", "change what we built for R-007" | `NOW.md`, `ROADMAP.md`, the brief's `## Revisions` |
| `pm-review` | Weekly, or when `pm-resume` says a review is due | "weekly review" | Inbox, `ROADMAP.md`, `LOG.md`, `config.md` |
| `pm-item` | Changing one roadmap item: add, edit, drop, block, move or insert at a position, reassign, or mark a task of yours done | "drop R-012", "put R-012 before R-008", "I've done R-009" | `ROADMAP.md`, `LOG.md` |
| `pm-board` | Seeing the task board, or moving, adding, inserting, or closing one card | "show the board", "move R-012 to Next" | Nothing in view mode; `ROADMAP.md`, `LOG.md` in edit modes |
| `pm-roadmap` | Seeing the full roadmap by milestone, or moving, adding, or inserting one item | "show the roadmap", "put R-012 at the top of Next" | Nothing in view mode; `ROADMAP.md` in edit modes |
| `pm-status` | Seeing the one-screen summary or your own queue | "where are we?", "what do I need to do?" | Nothing |
| `pm-up-next` | Seeing the ordered queue and the one next action without starting anything | "what's next?", "up next" | Nothing |
| `pm-export` | A tool needs the whole plan as JSON, you want the export refreshed or validated, or you want one value or ID from it | "export the plan", "update the status JSON", "what does the export say about R-012?" | `<PM root>/planning.json` and `planning.schema.json` (write); nothing (check, query) |
| `pm-lint` | You want the PM files checked or fixed against their format rules, or a pre-commit hook that checks them | "lint the planning files", "fix the PM formatting", "add a pre-commit hook for the plan" | Nothing (check, rules, hook); the PM files it fixes (fix) |
| `pm-docs-site` | You want the plan as a local, searchable web site (Board, Roadmap, Milestones, Graph, Features, Log, Risks, Now, Inbox, Briefs, Strategy, Decisions), a module or view added to it, to know whether it is current, or to move a template-built site onto the package; it builds a local site on the `@purview-dev/pm-docs-site` package | "add a docs site", "add the features page", "is the docs site current?" | `ROADMAP.md` (plan); the site folder, inside the item's workflow (build modes) |
| `pm-help` | Not sure which skill to use, or what is missing in the setup and how much context each session loads | "pm help" | Nothing |

Concepts to explain on request, from the pm-skills section and
`<pm-setup skill>/references/rules.md`: the PM root,
item IDs and fields, owners (agent, user, both), claimable items, the
inbox file, briefs, the Challenge protocol, Persistence, the
Non-interruption rules, PM commits and the `Commits` section in
`<PM root>/config.md`, the rules version and the upgrade check, drift and
`pm-rejoin`, the Handoffs table in `<PM root>/config.md`, the board
columns, the Roadmap order and edits rules, roadmap positions (`top`,
`bottom`, `before`, `after`), the up-next queue, the reference legend that
questions print, the escape options (`Explain <ID>`, `Show the
roadmap`, `Show the board`), bugs and severity, the risk register, risk
IDs, and how RAG is derived and overridden, revisions and `Revisits`,
the export file and its schema, the docs site and why its build modes run
inside a workflow (rule 9), completion records and the finish order (the
completion commit rides the item's branch and its pull request), feature
branches (each item on its own branch, staying put when asked, during an
interruption, or while a pull request is pending, and pulling before every
move), the operation stack and `pm-checkpoint` push/pop, the pause file
(`pm-pause` writes it, `pm-resume` continues and deletes it), `merged-unclosed` items,
named references (why an ID always carries its title), the Context budget
(one item per context, a fresh session between items), the context report
(estimated tokens per session type, characters / 4), and the two ways a
workflow may be interrupted (`pm-revise` to correct, `pm-checkpoint`
push/pop to suspend).

## Steps (overview)

1. **Diagnose.** Run these checks in order. Each failure is one finding
   with the skill that fixes it. Read-only git commands only.

   | # | Check | Finding if it fails | Fix |
   | --- | --- | --- | --- |
   | 1 | `AGENTS.md` or `CLAUDE.md` contains `<!-- pm-skills:start` | Rules not installed (`<PM root>/config.md` records the version when they were) | `pm-setup` |
   | 2 | `Rules version` in `<PM root>/config.md` equals the `version=` in `pm-setup`'s `references/AGENTS-section.md`, if readable; a legacy `version=` in the marker counts when `config.md` records none | `Rules out of date (v<old>, v<new> available)`, `Rules version not recorded`, or `Skills older than the rules (v<old>, v<new>)` | `pm-setup`, or `npx skills update` then `pm-setup` |
   | 3 | Every skill in the guide has an installed `SKILL.md` (same locations as `pm-setup` step 2) | Missing skills: names | `npx skills add https://github.com/purview-dev/pm-skills -y` |
   | 4 | Every file named in the `## Rule files` table of the installed section exists in the installed `pm-setup`'s `references/`; skipped when check 1 fails | `Reference file missing: <file>` (one per file) | `npx skills update`, then `pm-setup` |
   | 5 | `<PM root>/config.md` and `NOW.md` exist | PM state not initialised | `pm-init` |
   | 6 | `VISION.md` has no `[...]` placeholders left | Vision incomplete | `pm-strategy` (vision) |
   | 7 | `STRATEGY.md` exists and has at least one milestone and a `Current focus` | No strategy or focus | `pm-strategy` |
   | 8 | Every skill named in the Handoffs table in `config.md` is installed | Handoff skill missing: name | Edit the Handoffs table, or install it |
   | 9 | `NOW.md` is not malformed (fields as in `pm-resume`) | `NOW.md` malformed | Fix by hand, or `git restore` it |
   | 10 | If an item is active: its last checkpoint is under 7 days old | `Active item idle for <n> days` | `pm-resume`, then `pm-checkpoint` |
   | 11 | Next has a claimable item, or an item is active | Nothing claimable | `pm-review`, or the blocking user task |
   | 12 | Review due is false (`<pm-setup skill>/references/rules.md`: Shared definitions) | Review due | `pm-review` |
   | 13 | No inbox file has `Discuss: yes` and no brief has `Status: shaping` | `<n> ideas waiting for discussion` | `pm-shape` |
   | 14 | No `Owner: user` item blocks an agent item | `Your task <ID> <title> blocks <ID> <title>` | Do it, then `pm-item done <ID>` |
   | 15 | If the repository has `.csproj`, `.slnx`, or `.sln` files: a `research/*purview-fit.md` report exists | Purview fit not assessed | `pm-purview` |
   | 16 | If the repository has substantial code: a `research/` report exists | Roadmap not checked against the existing product | `pm-discover` |
   | 17 | `NOW.md` agrees with the work: when idle, the current branch does not match the `Branch name pattern`, or is a **Pending pull request** whose `## Done` line is written; when active, `Session` equals the current branch and that branch is not merged into the PM branch | Drifted from the lifecycle, or `Completion for <ID> did not land` | `pm-rejoin` |
   | 18 | **Uncommitted PM state** is empty | `<n>` uncommitted PM files | `pm-checkpoint`, which commits them |
   | 19 | If `<PM root>/planning.json` exists: it parses, its top-level keys match the schema, and its item order and counts match the Markdown | Export is stale or invalid: first difference | `pm-export` |
   | 20 | No open `Kind: bug` inbox file has `Severity: blocker` | Blocker bug open: title | `pm-revise`, or `pm-next` for its item |
   | 21 | If a docs site exists outside `node_modules/`: it is a package site (an `astro.config.ts` that imports `@purview-dev/pm-docs-site`), not a template site (a `pm-docs-site.json`, or a `src/lib/planning.ts` containing `PlanningExportError`); its dependency is `latest` (a `file:`/`link:` path is allowed where the repository develops the package); `bunx pm-docs-site version <site root>` (or the dependency in `package.json` when there is no `node_modules/` or the installed package predates the command) shows a version at least `pm-docs-site`'s `Minimum package version`; and the `schemaVersion` of `<PM root>/planning.json` is in the `schemaVersions` it prints | `Template site: run pm-docs-site upgrade`, `Docs site package is not installed: run bun install`, `Docs site package <installed> is below the minimum <minimum>`, `Docs site dependency is pinned (<spec>): set it to "latest"`, or `Docs site package reads schemaVersion <list>; the export is <m>` | `pm-docs-site check`, then its upgrade item |
   | 22 | `STACK.md` is missing or empty | `<n> stacked operations waiting` | `pm-checkpoint` (`pop`) |
   | 23 | No open risk in `RISKS.md` has `Reviewed: never`, and every red open risk has a `Mitigation` other than `none` | `<n> unreviewed risks`, or `Red risk without a mitigation: RK-NNN <title>` | `pm-risk review`, or `pm-risk mitigate <RK-NNN>` |
   | 24 | The `Commits` section of `config.md` sets `PM state commit`, `PM branch`, and `Export on commit` | `Commits setting missing: <names>` (PM commits ask, or the export lags) | `pm-setup` |
   | 25 | If an item is active, its `Session` is not the PM branch, and `git rev-list --count HEAD..@{upstream}` is 0 (against the remote refs already fetched) | `<ID> <title> is on the PM branch` (expected only when the user asked to stay there), or `<branch> is <n> commits behind <upstream>` | `pm-rejoin`, or `git pull --ff-only` |
   | 26 | `PAUSE.md` is missing | `Paused on <Session> at <Paused>: <Running>` | `pm-resume` on `<Session>` |
   | 27 | If Bun is installed: `bun <pm-lint skill>/scripts/lint.ts check --format json` reports no error (read-only) | `<n> PM format errors: <first file:line rule>` | `pm-lint fix`, then the skill that owns the file |
   | 28 | If `<PM root>/decisions/` exists: no ADR has `Status: proposed` with a `Date` at least the review cadence before today (imported ADRs included), except one whose `Item` is still open (in `NOW.md` or `ROADMAP.md`) | `<n> ADRs proposed since <oldest date>` | `pm-review` |
   | 29 | If `<PM root>/decisions/` exists: the `adr/*` rules (`adr/header`, `adr/sections`, `adr/id`, `adr/links`) report nothing, with `bun <pm-lint skill>/scripts/lint.ts check <PM root>/decisions --root . --no-export` when Bun is installed, else by reading each ADR | `<n> ADR findings: <first file:line rule>` | `pm-adr check` |
   | 30 | If `<PM root>/planning.json` exists: `git check-attr merge -- <PM root>/planning.json` prints `pm-export`, `git config merge.pm-export.driver` is set, and the PM branch has not diverged from `<remote>/<PM branch>` (against the remote refs already fetched) | `planning.json merge driver not registered`, or `<PM branch> diverged from <remote>/<PM branch> (<a> ahead, <b> behind)` | `pm-setup`, or `bun <pm-next skill>/scripts/sync.ts pull` |
   | 31 | If Bun is installed: `bun <pm-help skill>/scripts/context.ts --root . --format json` lists no `tidy` entry | `<file> is <n> characters (limit <m>); tidy it` | `pm-park` the tidy work |

   Stop at the first failing check among 1 to 5; later checks depend on
   them.
2. **Recommend.** The recommendation is the fix for the first failing
   check. If nothing fails, it is the next action from `pm-resume`'s
   rules (usually `pm-next`, or continuing the active item).
3. Show the output. Then ask one choice question: `Run <recommended
   skill> now?` with the options `Run it (recommended)` and `Explain
   another skill`. On `Explain another skill`, ask which, offering the 3
   skills most relevant to the findings as options.

## Steps (explain)

1. Match the request to a skill or concept. If it matches none, offer the
   2 or 3 closest skills as choices.
2. Answer from the skill guide row and the skill's `SKILL.md`: what it
   does, when to use it, what to say to start it, what it writes, and
   what it never does. For a concept, quote the definition from the
   pm-skills section or `<pm-setup skill>/references/rules.md`.
3. If the PM state exists and the workflow is not active, add one line on
   whether the skill applies right now and why.

## Output (overview)

```markdown
## PM help

- Rules: <v<n> installed | out of date (v<old> to v<new>) | skills older (v<old> to v<new>) | version not recorded | not installed>
- Skills: <n>/<total> installed
- PM state: <initialised at <PM root> | not initialised>
- Now: <ID Title (stage) | idle>

## What's missing

- <finding>: fix with `<skill or command>`

## Context

<the table and bullets printed by `bun <pm-help skill>/scripts/context.ts --root .` | Context report needs Bun.>

## Skills

| Skill | Use it when |
| --- | --- |
| <every skill from the guide, one row each> | |

## Do this next

1. <the recommendation>
   - Start with: <skill name or command>
   - Done when: <observable check>
```

Omit `What's missing` when every check passes. The Skills table lists
every skill; it is exempt from the 5-bullet limit. The `Context` section
is the context report's output verbatim: estimated tokens (characters / 4)
for each session type with its three largest contributors, from the
session map in `references/sessions.json`. It is information, never a
finding (check 31 reports a tidy recommendation), and explain mode never
runs it.

## Output (explain)

```markdown
## <skill or concept>

- What: <one sentence>
- Use when: <one sentence>
- Start with: "<example phrase>"
- Writes: <files | nothing>
- Never: <the main thing it will not do>
- Right now: <applies | does not apply>, because <fact>
```
