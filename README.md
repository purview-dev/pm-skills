# Delivery Skills

Agentic product, experience and systems delivery. A specification-driven framework for discovering, designing, engineering, validating, releasing and evolving products and systems. Project management is supporting; the pm-skills repository and 16 pm-* entry points remain compatible. No external development workflow is required.

Start with [Product and systems delivery](docs/wiki/guide/Product-and-Systems-Delivery.md).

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

16 capabilities. Former standalone commands are operation aliases inside their owning capability; existing checkpoints remain valid.

| Skill | Responsibility |
| --- | --- |
| [`pm-setup`](skills/pm-setup/SKILL.md) | Install, initialize, assess, configure, upgrade and migrate planning |
| [`pm-discover`](skills/pm-discover/SKILL.md) | Discover product evidence, analyse requirements and explore experiments |
| [`pm-specify`](skills/pm-specify/SKILL.md) | Define, revise and maintain product requirements and decisions |
| [`pm-shape`](skills/pm-shape/SKILL.md) | Brainstorm, challenge, compare alternatives and slice ideas |
| [`pm-strategy`](skills/pm-strategy/SKILL.md) | Set vision, strategy, milestones and priorities |
| [`pm-roadmap`](skills/pm-roadmap/SKILL.md) | Manage roadmap, board, items, inbox, bugs and backlog review |
| [`pm-status`](skills/pm-status/SKILL.md) | Read current status, ordered queue and landing state |
| [`pm-design`](skills/pm-design/SKILL.md) | Design UX/CX, systems, contracts, design systems and engineering principles |
| [`pm-plan`](skills/pm-plan/SKILL.md) | Break designs into independently verifiable implementation tasks |
| [`pm-execute`](skills/pm-execute/SKILL.md) | Implement, debug, revise, delegate and manage isolated worktrees |
| [`pm-verify`](skills/pm-verify/SKILL.md) | Verify implementation, tests, review and acceptance evidence |
| [`pm-session`](skills/pm-session/SKILL.md) | Claim, checkpoint, pause, resume and reconcile delivery sessions |
| [`pm-risk`](skills/pm-risk/SKILL.md) | Identify, assess, review and mitigate risks |
| [`pm-ship`](skills/pm-ship/SKILL.md) | Land work, review release readiness and measured outcomes |
| [`pm-docs`](skills/pm-docs/SKILL.md) | Manage knowledge portal, docs, export and validation |
| [`pm-help`](skills/pm-help/SKILL.md) | Explain capabilities, diagnose setup, recommend tools and author skills |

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
