# pm-help: default procedure

Read only when selected by the capability router. Relative reference paths resolve from the capability directory.

Explain skills and recommend the next action based on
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
| `diagnose-session` | "Why did the agent miss my specification?" | Inspect authorised session evidence; see references/session-diagnostics.md |

## Guard

- If a workflow is active, only `explain` mode may run, and only from the
  skill guide below, without reading PM state. Answer in at most 5 lines,
  then resume the step in progress. For `overview`, apply
  Non-interruption rule 4. Diagnose-session is read-only but requires the
  workflow to be paused or finished; follow references/session-diagnostics.md.
- If the pm-skills section is missing from the agent instructions, still
  run: diagnosis check 1 reports it.

## Skill guide

Explain the row; read the skill only when details are needed.

| Skill | Responsibility |
| --- | --- |
| `pm-setup` | Install, initialize, assess, configure, upgrade and migrate planning |
| `pm-discover` | Discover customer needs, research evidence, requirement impact and experiments |
| `pm-specify` | Define, revise and maintain product requirements and decisions |
| `pm-shape` | Brainstorm, challenge, compare alternatives and slice ideas |
| `pm-strategy` | Set vision, strategy, milestones and priorities |
| `pm-roadmap` | Manage roadmap, board, items, inbox, bugs and backlog review |
| `pm-status` | Read current status, ordered queue and landing state |
| `pm-design` | Design delivery scope, experiences, systems, contracts and engineering principles |
| `pm-plan` | Break designs into independently verifiable implementation tasks |
| `pm-execute` | Implement, debug, revise, delegate and manage isolated worktrees |
| `pm-verify` | Verify implementation, experience, systems, security and acceptance evidence |
| `pm-session` | Claim, checkpoint, pause, resume and reconcile delivery sessions |
| `pm-risk` | Identify, assess, review and mitigate risks |
| `pm-ship` | Land verified delivery, assess release readiness and observe outcomes |
| `pm-docs` | Manage knowledge and docs sites, export planning JSON and validate PM files |
| `pm-help` | Explain capabilities, diagnose setup, recommend tools and author skills |

Concepts to explain on request, from the pm-skills section and
`<pm-setup skill>/references/rules.md`: the PM root,
item IDs and fields, owners (agent, user, both), claimable items, the
inbox file, briefs, the Challenge protocol, Persistence, the
Non-interruption rules, PM commits and the `Commits` section in
`<PM root>/config.md`, the rules version and the upgrade check, drift and
`pm-rejoin`, the Handoffs table in `<PM root>/config.md`, the board
columns, the Roadmap order and edits rules, roadmap positions (`top`,
`bottom`, `before`, `after`), the up-next queue, the named context used in questions, read-only explanations and views, bugs and severity, the risk register, risk
IDs, and how RAG is derived and overridden, revisions and `Revisits`,
the export file and its schema, the docs site and why its build modes run
inside a workflow (rule 9), completion records and the finish order (the
completion commit rides the item's branch and its pull request), feature
branches (each item on its own branch, staying put when asked, during an
interruption, or while a pull request is pending, and pulling before every
move), the operation stack and `pm-checkpoint` push/pop, the pause file
(`pm-pause` writes it, `pm-resume` continues and deletes it), `merged-unclosed` items,
named references (why an ID always carries its title), the Context budget
(one bounded item context at a time, automatic continuation when authorised), the context report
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
   | 3 | Every capability in the guide has an installed `SKILL.md` (same locations as `pm-setup` step 2) | Missing skills: names | `npx skills add https://github.com/purview-dev/pm-skills -y` |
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
   | 27 | If Bun is installed: `bun <pm-docs skill>/references/pm-lint/scripts/lint.ts check --format json` reports no error (read-only) | `<n> PM format errors: <first file:line rule>` | `pm-lint fix`, then the skill that owns the file |
   | 28 | If `<PM root>/decisions/` exists: no ADR has `Status: proposed` with a `Date` at least the review cadence before today (imported ADRs included), except one whose `Item` is still open (in `NOW.md` or `ROADMAP.md`) | `<n> ADRs proposed since <oldest date>` | `pm-review` |
   | 29 | If `<PM root>/decisions/` exists: the `adr/*` rules (`adr/header`, `adr/sections`, `adr/id`, `adr/links`) report nothing, with `bun <pm-docs skill>/references/pm-lint/scripts/lint.ts check <PM root>/decisions --root . --no-export` when Bun is installed, else by reading each ADR | `<n> ADR findings: <first file:line rule>` | `pm-adr check` |
   | 30 | If `<PM root>/planning.json` exists: `git check-attr merge -- <PM root>/planning.json` prints `pm-export`, `git config merge.pm-export.driver` is set, and the PM branch has not diverged from `<remote>/<PM branch>` (against the remote refs already fetched) | `planning.json merge driver not registered`, or `<PM branch> diverged from <remote>/<PM branch> (<a> ahead, <b> behind)` | `pm-setup`, or `bun <pm-session skill>/references/pm-next/scripts/sync.ts pull` |
   | 31 | If Bun is installed: `bun <pm-help skill>/scripts/context.ts --root . --format json` lists no `tidy` entry | `<file> is <n> characters (limit <m>); tidy it` | `pm-park` the tidy work |

   Stop at the first failing check among 1 to 5; later checks depend on
   them.
2. **Recommend.** The recommendation is the fix for the first failing
   check. If nothing fails, it is the next action from `pm-resume`'s
   rules (usually `pm-next`, or continuing the active item).
3. Show the output; diagnosis is read-only. If the user requested a fix,
   route the authorised remedy via recovery; otherwise report the next
   action without a confirmation prompt.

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

## Next

- <Next outcome, status and observable check; omit if none>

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
- Example request: "<natural-language phrase>"
- Writes: <files | nothing>
- Never: <the main thing it will not do>
- Right now: <applies | does not apply>, because <fact>
```
