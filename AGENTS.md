# Agent instructions

This repository packages project-management workflows as reusable agent
skills (`skills/pm-*/SKILL.md`) and dogfoods them: `planning/` is its live PM
state, changed only through the `pm-*` skills. Run `just setup-skills` once
per clone so agents load `skills/pm-*` directly.

## Rules that always apply

- Every change under `skills/` raises the rules version: `just bump major`
  or `premajor`, then `pm-setup` (on an unreleased `N.0.0-pre` line,
  `just bump prerelease`). Add a `Version N` upgrade note when the rules
  change.
- An export format change edits the schema, the example, the SKILL.md field
  map, and `skills/pm-export/scripts/planning.ts` together.
- A PM file format change edits its `pm-lint` rule in the same commit.
- A new shipped skill goes in the README, managed-section, `pm-setup`
  inventory, and `pm-help` tables.
- Keep skills framework-neutral: handoffs live in `planning/config.md`.
- Run `just verify` before pushing; `just lint-check` runs the full CI suite.

## Where things are

| File | Holds | Read when |
| --- | --- | --- |
| [Architecture](docs/wiki/contributing/Architecture.md) | The lifecycle, shared rules, managed section, export, PM file format, docs site | Changing a skill, a format, the export, or the section |
| [Development](docs/wiki/contributing/Development.md) | Tools, `just` recipes, checks, hooks, adding a skill | Building, testing, or adding a skill |
| [Versions and releases](docs/wiki/contributing/Versions-and-Releases.md) | Version rules, bumps, release and publish workflows | Bumping or releasing |
| [Conventions](docs/wiki/contributing/Conventions.md) | Skill structure, PM state model, docs site, bounded PM actions, Markdown | Any change |
| [Repository layout](docs/wiki/contributing/Repository-Layout.md) | Where each file lives | Finding a file |
| [`AGENTS-section.md`](skills/pm-setup/references/AGENTS-section.md) | The source of the managed section; the shared rules are in `rules.md` beside it | Changing the shared rules |
<!-- pm-skills:start -->
<!-- Managed by pm-setup. Edit outside these markers; content inside is replaced on upgrade.
     Installed copies keep this marker without a version: the version of record is
     `Rules version` in the PM root config.md. -->

## Project management layer (`pm-*` skills)

Route via orchestration.md. Explicit requests approve that scoped step. Dispatch authorised handoffs yourself; never tell users to invoke skills. Ask for decisions, not commands. Preserve edits; apply recovery.md on blockers. Match process to the work (`proportionality.md`): maintenance runs directly, on any branch, beside an active item.

`pm-setup` selects **PM root**, a repository-relative directory
(default `planning/`).

- PM state directory: `planning/`

| Skill | Purpose | When it may run |
| --- | --- | --- |
| `pm-setup` | Assess migration, install or upgrade | User asks; upgrade gate |
| `pm-analyse` | Analyse specification quality and impact | User asks; review gate |
| `pm-verify` | Verify implementation and record evidence | Before tracked completion |
| `pm-debug` | Investigate defect root cause | User asks; execution substep |
| `pm-test` | Risk-based testing and regression evidence | Execute/verify; user asks |
| `pm-code-review` | Review implementation and resolve feedback | Execute/verify; user asks |
| `pm-delegate` | Bounded, optional agent orchestration | When authorised |
| `pm-worktree` | Inspect or manage isolated worktrees | User asks; prepare/cleanup approved |
| `pm-skill` | Author and evaluate skills | User asks |
| `pm-accept` | Conversational acceptance | User asks; acceptance gate |
| `pm-specify` | Define and evolve a product specification; persist every decision | User asks; resume discovery |
| `pm-explore` | Build a reversible experiment, without delivery ceremony | User asks |
| `pm-design` | Design a claimed item against agreed requirements | Design stage |
| `pm-plan` | Translate the design into verifiable tasks | Plan stage |
| `pm-execute` | Implement and verify the approved plan | Execute stage |
| `pm-init` | Create the PM root, write `VISION.md`, seed the roadmap | User asks |
| `pm-resume` | Resume work or discovery from persisted state | Session start, after compaction, or user asks |
| `pm-rejoin` | Reconcile git and PM state; rejoin the lifecycle | Drift or user asks |
| `pm-next` | Pick and claim the next claimable item on its own feature branch, hand off to design | No active item; user intent or authorised batch |
| `pm-park` | Capture an idea, bug, question, or inspiration without derailing | Any time (capture only in a workflow) |
| `pm-bug` | Capture reproducible defects and evidence | Any time (capture only during a workflow), user asks |
| `pm-risk` | Manage risks and mitigations | Any time (capture and view only during a workflow), user asks |
| `pm-adr` | Manage architecture decisions | Any time (new, supersede, accept, view, check in a workflow), user asks |
| `pm-engineering` | Manage technologies, principles and imported ADRs | User asks (view only during a workflow) |
| `pm-shape` | Discuss, challenge, and flesh out one idea; decide park, roadmap, build, or drop | No active workflow, user asks |
| `pm-discover` | Analyse the existing product, its history and usage, or answer a product question | No active workflow, user asks |
| `pm-strategy` | Set vision, milestones, bets, and decisions; generate or re-plan the roadmap | User asks, or another PM skill recommends it |
| `pm-purview` | Recommend relevant Purview .NET tools | User asks, or `pm-init`, `pm-discover`, `pm-shape`, `pm-strategy` find a .NET need it covers |
| `pm-checkpoint` | Checkpoint, suspend, resume or close items | Session end, before compaction, stage end, user asks |
| `pm-ship` | Push, watch, and merge the item's pull request; sync `main` | Finish stage, after `pm-checkpoint` `done` |
| `pm-pause` | Persist session position, pending question and next action | User asks to pause, including mid-workflow |
| `pm-revise` | Rewind, correct or revise built work | User asks, or a `Done when` check fails, including mid-workflow |
| `pm-review` | Weekly triage of inbox and roadmap | User asks, or `pm-resume` says review is due |
| `pm-item` | Add, edit, drop, block, unblock, move (including position), reassign, or complete one roadmap item | User asks |
| `pm-board` | Show the task board; move, add, insert, or close one card | User asks |
| `pm-roadmap` | Show the full roadmap; move, add, or insert one item | User asks |
| `pm-status` | Show the summary or the user's queue (read-only) | User asks |
| `pm-export` | Export, validate or query the delivery plan | User asks, or a tool needs the plan as JSON (check and query only during a workflow) |
| `pm-lint` | Validate PM files, fix layout or print hooks | User asks (check, rules, hook in a workflow); every PM commit runs it (`commit.md`, step 6) |
| `pm-docs-site` | Manage the searchable delivery docs site | User asks (check and maintain in a workflow); build modes run in a docs-site item's execute stage (rule 9) |
| `pm-up-next` | Show the ordered queue and the one next action (read-only) | User asks |
| `pm-help` | Explain, diagnose and recommend (read-only) | User asks (explain mode only during a workflow) |

State and **Handoffs** live in PM root and its `config.md`. Configure
handoffs there, not in skills. "The rules" means this section and **Rule files**.

## Rule files

These rules live in `pm-setup`'s `references/` folder (`<pm-setup skill>`).
Every skill reads `rules.md` once per session; read another file when a step
cites it. A missing file is a broken install: run `pm-setup`.

| File | Holds |
| --- | --- |
| `upgrade.md` | Upgrading before work resumes, version notes, Rules version, Skills version, Legacy version |
| `proportionality.md` | Work classes, proportionate process, maintenance during a workflow, execution intent, continuing into validation |
| `assurance.md` | Risk-based verification and bounded delegation |
| `specification.md` | Optional product book, requirements, and discovery checkpoint |
| `formats.md` | Inbox file, Brief, Stack file, Pause file, Bug, Risk register, ADR, Engineering file |
| `git.md` | Main worktree, PM branch, Item branch, Uncommitted PM state, PM git commands |
| `commit.md` | Committing PM state, Completion rides the branch |
| `branch.md` | Feature branches |
| `sync.md` | Remote, Pull latest, PM sync, PM base, Pending pull request, Claimed on a branch, Merged-unclosed, Drift |
| `rules.md` | Shared definitions, Read before deciding, Reference legend, Quick capture |
| `workflow.md` | Non-interruption rules, Persistence, Asking the user, Communication contract |
| `orchestration.md` | Intent and modes |
| `recovery.md` | Blocker recovery |
| `interaction.md` | Stage gates |
| `context.md` | Bounded operations, Context budget |
| `edits.md` | Roadmap order and edits, Challenge protocol |
| `definitions.md` | Risk IDs, RAG, Decisions folder, ADR IDs, Decision split, Principle IDs, Revision, Unmerged completion, Export file, Export schema, Docs site |

## Performance (mandatory)

Measure this repository and an installed consumer.

- **Session context.** `bun <pm-help skill>/scripts/context.ts --root .`:
  `always` is 2,600 estimated tokens or less here and 2,100 or less
  installed; every other installed session is 24,000 or less; this section
  is 15,000 characters or less. `scripts/performance.test.ts` builds an
  installed fixture and fails past either budget.
- **Push.** `just verify` stays under 30 seconds. A suite at 10s per file or
  more, or needing a browser, network, or built site, runs in CI and
  `just lint-check`, never `just verify`.
- **Per-write cost.** A pre-commit or commit-msg step stays under 2 seconds;
  a PM write adds at most `pm-lint` and the export refresh.
- **Skill reads.** A file a skill reads at one step is 5,000 estimated
  tokens or less; split a larger skill into `references/`.
- **Handoff.** `just perf` reports the design, plan, execute, and finish
  skill each stage loads from `config.md`, and warns above 5,000 estimated
  tokens; point a stage at a leaner skill rather than carry an oversized one.

A change that exceeds a budget restores it, or raises it with the measured
number and the reason in a `Version N` note. Never leave a budget unmeasured.

<!-- pm-skills:end -->
