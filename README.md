# pm-skills

Project-management skills for a solo developer using AI coding agents.
Native skills cover product discovery, specification, reversible experiments, and tracked implementation. No external development workflow is required.

Ideas are captured in one line at any time, shaped and challenged before
they reach the roadmap, and every decision is written to a planning file
the moment it is made, so a new or compacted session resumes from the
files. Output is literal and predictable: one next action, an explicit
"done when", and fixed templates.

Process is proportionate to the work: a dependency bump, a docs-site or
pm-skills update, a CI repair or a documentation fix is maintenance and runs
directly on your branch, beside an active item, without a roadmap item,
milestone, plan or feature branch. You describe what you want; the agent
picks the skills. See
[Proportionate work and independent maintenance](docs/wiki/guide/Proportionate-Work.md).

The full documentation starts at [`docs/wiki/Home.md`](docs/wiki/Home.md).

**Documentation:** [PM Skills documentation](https://purview.dev/docs/pm-skills/)

## Install

Run this from the root of the target repository:

```bash
npx skills add https://github.com/purview-dev/pm-skills -y
```

Then ask your agent to set up project planning. It merges the managed rules
into `AGENTS.md` or `CLAUDE.md` and initializes delivery planning only if
requested. For product discovery or an exploratory build, simply describe
your goal; no planning setup or named invocation is mandatory.
`pm-help` explains every skill and recommends the next one. Other install options and the first run are in
[Installation](docs/wiki/guide/Installation.md).

## Skills

| Skill | Purpose | When it runs |
| --- | --- | --- |
| [`pm-setup`](skills/pm-setup/SKILL.md) | Install, update, migrate, repair, verify or configure pm-skills: merge the rules into the agent file, record the rules version, ask the configuration interview to set, update or reset settings to defaults, check the components against each other | User asks; upgrade gate; any branch, beside active work |
| [`pm-analyse`](skills/pm-analyse/SKILL.md) | Analyse specification quality and impact | User asks; review gate |
| [`pm-verify`](skills/pm-verify/SKILL.md) | Verify implementation and record evidence | Before tracked completion |
| [`pm-debug`](skills/pm-debug/SKILL.md) | Investigate defect root cause | User asks; execution substep |
| [`pm-test`](skills/pm-test/SKILL.md) | Risk-based testing and regression evidence | Execute/verify; user asks |
| [`pm-code-review`](skills/pm-code-review/SKILL.md) | Review implementation and resolve feedback | Execute/verify; user asks |
| [`pm-delegate`](skills/pm-delegate/SKILL.md) | Bounded, optional agent orchestration | When authorised |
| [`pm-worktree`](skills/pm-worktree/SKILL.md) | Inspect or manage isolated worktrees | User asks; prepare/cleanup approved |
| [`pm-skill`](skills/pm-skill/SKILL.md) | Author and evaluate skills | User asks |
| [`pm-accept`](skills/pm-accept/SKILL.md) | Conduct conversational acceptance | User asks; manual acceptance gate |
| [`pm-specify`](skills/pm-specify/SKILL.md) | Define and evolve a product specification; persist every decision | User asks; resume discovery |
| [`pm-explore`](skills/pm-explore/SKILL.md) | Build a reversible experiment, without delivery ceremony | User asks |
| [`pm-design`](skills/pm-design/SKILL.md) | Design a claimed item against agreed requirements | Design stage |
| [`pm-plan`](skills/pm-plan/SKILL.md) | Translate the design into verifiable tasks | Plan stage |
| [`pm-execute`](skills/pm-execute/SKILL.md) | Implement and verify the approved plan | Execute stage |
| [`pm-init`](skills/pm-init/SKILL.md) | Create the PM state directory, ask the full configuration questions, write the vision, seed the roadmap | User asks, once per repo |
| [`pm-resume`](skills/pm-resume/SKILL.md) | Where you stopped, the next action, and what is waiting for you | Session start, after compaction |
| [`pm-rejoin`](skills/pm-rejoin/SKILL.md) | Find the real position in the lifecycle and rejoin at the right stage | The thread is lost, or state and work disagree |
| [`pm-next`](skills/pm-next/SKILL.md) | Check, claim, and hand off the next item to design | No active item |
| [`pm-up-next`](skills/pm-up-next/SKILL.md) | Show the ordered queue, landing state, and the one next step, without claiming | User asks |
| [`pm-park`](skills/pm-park/SKILL.md) | Capture an idea, bug, question, or inspiration in one line | Any time |
| [`pm-bug`](skills/pm-bug/SKILL.md) | Log a defect with the facts a fix needs, and route it | Any time |
| [`pm-risk`](skills/pm-risk/SKILL.md) | Capture a risk in one line; add, update, re-rate (RAG), review, mitigate, close, or remove risks | Any time (capture and view mid-task) |
| [`pm-adr`](skills/pm-adr/SKILL.md) | Record, supersede, accept, deprecate, view, check, or import architecture decision records | Any time (record, accept, view, and check mid-task) |
| [`pm-engineering`](skills/pm-engineering/SKILL.md) | Show, add, change, remove, or import the technology and engineering principles | User asks (view mid-task) |
| [`pm-revise`](skills/pm-revise/SKILL.md) | Correct built work: rewind a stage, fix in place, or open a revision item | Built work is wrong, even mid-workflow |
| [`pm-shape`](skills/pm-shape/SKILL.md) | Brainstorm and challenge one idea into a brief and a decision | No active workflow |
| [`pm-discover`](skills/pm-discover/SKILL.md) | Analyse code, history, and usage for evidence; answer product questions | No active workflow |
| [`pm-strategy`](skills/pm-strategy/SKILL.md) | Milestones, focus, bets, decisions; generate or re-plan the roadmap | User asks |
| [`pm-purview`](skills/pm-purview/SKILL.md) | Recommend [Purview](https://purview.dev/) .NET tools only where they add value | New project, or a matching .NET need |
| [`pm-checkpoint`](skills/pm-checkpoint/SKILL.md) | Save state and decisions, record stage changes, suspend or resume an operation, close finished items on their branch | Session or stage end, before compaction, an emergency pause |
| [`pm-ship`](skills/pm-ship/SKILL.md) | Push, open, monitor, and merge the item's pull request on GitHub or Azure DevOps (auto-merge or auto-complete where policy allows), then sync `main` | The finish stage, after the item closes |
| [`pm-pause`](skills/pm-pause/SKILL.md) | Write the session's position (step in progress, open question, next action) for `pm-resume` to continue and then delete | You stop mid-task, with or without an active item |
| [`pm-review`](skills/pm-review/SKILL.md) | Triage the inbox, check roadmap health, order Next | Weekly |
| [`pm-item`](skills/pm-item/SKILL.md) | Add, edit, drop, block, move or insert at a position, reassign, or complete one item | User asks |
| [`pm-board`](skills/pm-board/SKILL.md) | Task board; move, add, insert, or close one card | User asks |
| [`pm-roadmap`](skills/pm-roadmap/SKILL.md) | Full roadmap by milestone; move, add, or insert one item | User asks |
| [`pm-status`](skills/pm-status/SKILL.md) | Summary or your queue (read-only) | User asks |
| [`pm-export`](skills/pm-export/SKILL.md) | Write the whole plan as `planning.json` plus its schema with a bundled Bun script, check them, or query one value or ID (read-only) | User asks, or a tool needs the plan as JSON |
| [`pm-lint`](skills/pm-lint/SKILL.md) | Check every PM file against its format and schema rules, fix the layout ones, or print a pre-commit hook (lefthook, husky, git) | User asks; every PM commit runs it |
| [`pm-docs-site`](skills/pm-docs-site/SKILL.md) | Plan, build, extend, maintain, or check the local, searchable site that renders `planning.json`, built on the `@purview-dev/pm-docs-site` package, with milestone and feature pages by default; `maintain` upgrades or repairs an existing site in place, and `upgrade` migrates a template-built site onto the package | User asks; `maintain` runs on any branch beside active work; builds run inside the site item's workflow |
| [`pm-help`](skills/pm-help/SKILL.md) | Explain each skill, find what is missing, recommend the next skill (read-only) | Any time you are unsure |

## Choose the depth

- Direct fix: do the small, understood change and verify it; no PM setup.
- `pm-explore`: test a hypothesis with a reversible build.
- `pm-specify`: define or evolve a product through durable, adaptive Q&A.
- `pm-next`: claim a delivery item and run native design, plan, execute and finish.

See [Product discovery and delivery](docs/wiki/guide/Product-Discovery.md).

See [Native engineering lifecycle](docs/wiki/guide/Engineering-Lifecycle.md) for testing, review, delegation, worktrees and durable discovery.

See [Specification assurance](docs/wiki/guide/Specification-Assurance.md) for
traceability, verification, debugging, acceptance and behavioural evaluations.

## Choose the interaction mode

Speak naturally. No command or skill name is required; the managed rules
route requests to the smallest appropriate workflow.

- **Manual**: work through each meaningful stage together (or each task
  when requested).
- **Hybrid** (default): automatically continue approved work; ask only
  about material decisions, scope changes and needed permissions.
- **Autonomous**: execute an authorised bounded objective, including
  verified delivery and landing where permitted. Stop for real blockers,
  unapproved external effects and decisions outside delegated authority.

Set the repository preference in `planning/config.md` (`## Interaction`,
`- Mode: hybrid`), or override it for the current request in ordinary
language. Scope, risk, ownership, verification and landing policies apply
in all modes. A user may switch modes at any stage. For example, "Let's
define the product one question at a time" followed by "Implement the
approved slice and open a PR; ask only if blocked."

See [the orchestration contract](skills/pm-setup/references/orchestration.md)
and [behavioural evaluations](evaluations/README.md).

## How it fits together

`pm-resume` reads where work stopped, `pm-next` claims an item on its own
branch and hands it to the workflow's design, plan, execute, and finish
stages, `pm-checkpoint` records each stage and closes the item on its
branch, and `pm-ship` lands it: push, pull request, checks, merge, and
`main` synced. The diagram and the role of every
other skill are in [The loop](docs/wiki/guide/The-Loop.md).

## The docs-site package

[`@purview-dev/pm-docs-site`](packages/pm-docs-site/README.md) renders
the project site from `planning.json` as an npm package, so a site is
`package.json`, a lockfile, and `astro.config.ts`, with Astro and
Starlight pinned by the package, instead of a copy of the `pm-docs-site`
templates. It is published on npm as a stable release, and `pm-docs-site`
builds every site on it (at least `0.1.0`). It
is versioned and tagged on its own
(`pm-docs-site-v<version>`) and published from
`.github/workflows/publish-pm-docs-site.yml`. See
[The docs-site package](docs/wiki/guide/Docs-Site-Package.md).

## Documentation

- [Installation](docs/wiki/guide/Installation.md)
- [The loop](docs/wiki/guide/The-Loop.md)
- [Non-interruption guarantee](docs/wiki/guide/Non-Interruption.md)
- [Using a different workflow framework](docs/wiki/guide/Other-Workflow-Frameworks.md)
- [Upgrading](docs/wiki/guide/Upgrading.md)
- [Migration from existing projects and workflows](docs/wiki/guide/Migration.md)
- [The docs-site package](docs/wiki/guide/Docs-Site-Package.md)
- [Planning files](docs/wiki/reference/Planning-Files.md) and the
  [version history](docs/wiki/reference/Version-History.md)
- Contributing: [architecture](docs/wiki/contributing/Architecture.md),
  [development](docs/wiki/contributing/Development.md),
  [versions and releases](docs/wiki/contributing/Versions-and-Releases.md),
  [conventions](docs/wiki/contributing/Conventions.md), and the
  [repository layout](docs/wiki/contributing/Repository-Layout.md)

## License

MIT. See [`LICENSE.md`](LICENSE.md).
