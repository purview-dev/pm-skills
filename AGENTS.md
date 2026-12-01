# Agent instructions

## Project structure and architecture

This repository packages project-management workflows as reusable agent
skills. Each `skills/pm-*/SKILL.md` defines a skill's trigger, guardrails,
steps, and output format. `pm-init` supplies the templates for the state
those skills manage in a consuming repository.

This repository dogfoods its own skills. `planning/` is its live PM state,
created by `pm-init` and changed only through the `pm-*` skills (rules
below, in the managed section); `skills/pm-init/templates/` stays the
consumer template. The managed section at the end of this file is
installed by `pm-setup` from `skills/pm-setup/references/AGENTS-section.md`,
and `docs-site/` is the project site that `pm-docs-site` builds from
`planning/planning.json`. Run `just setup-skills` once per clone so the
agents working here load `skills/pm-*` directly.

The skills form a lifecycle: `pm-setup` installs the shared rules,
`pm-init` creates project state, `pm-resume` reads it, `pm-next` claims an
item and hands off to a development workflow, `pm-checkpoint` records
progress, suspends and resumes an operation, commits the PM state, or
closes the item on its branch, and `pm-review`
triages the roadmap and inbox. `pm-rejoin` re-establishes the position
when a session drifts out of the lifecycle. `pm-park` captures ideas (from
the user or the agent) without interrupting active work. `pm-pause` writes
the session's position to `PAUSE.md`, with or without an active item, and
`pm-resume` continues from it and deletes it. `pm-shape`
discusses and challenges one idea into a brief, `pm-discover` analyses the
existing product for evidence, and `pm-strategy` owns vision, milestones,
and roadmap generation. `pm-bug` logs a defect with the facts a fix needs
and routes it, `pm-risk` captures a risk at any time (like `pm-park`) and
manages the risk register (`RISKS.md`, RAG derived from likelihood and
impact), `pm-revise` corrects built work, and `pm-checkpoint`
`push`/`pop` suspends and resumes an operation, so an emergency never loses
work. `pm-export` writes the derived
`planning.json` and its schema inside the PM root or checks them.
`pm-purview` matches .NET projects to Purview tools using the dated
snapshot in `skills/pm-purview/references/catalogue.md`; refresh that
snapshot from `https://purview.dev/llms.txt` when Purview releases change.
`pm-export` owns `skills/pm-export/references/planning.schema.json`, the
contract for the `<PM root>/planning.json` it writes. The export is derived
output, so the schema, its `schemaVersion`, and
`skills/pm-export/references/planning.example.json` change together;
`scripts/validate.ts` fails when they drift, and validates the example and
the docs-site fixture against the schema. `skills/pm-export/scripts/` is the
exporter the skill runs: `planning.ts` is the field map as code (Markdown to
document), `schema.ts` a dependency-free validator for the keywords the
schema uses, and `export.ts` the CLI (`write`, `check`, `validate`, `get`,
`find`, `summary`). A format change edits the schema, the example, the
SKILL.md field map, and `planning.ts` together, and `just test` runs
`export.test.ts` against the synthetic repository in
`scripts/__fixtures__/repo/`.
`pm-lint` owns the **PM file format** (managed section): the rules are in
`skills/pm-lint/references/rules.md` and their code in
`skills/pm-lint/scripts/` (`rules.ts` the catalogue, `format.ts` the
Markdown subset, `structure.ts` the per-file schemas and cross-file
references, `lint.ts` the CLI). A rule is added to the catalogue, the
rules file, and a test together; `lint.test.ts` fails when the catalogue
and `rules.md` differ, and requires a fresh `pm-init` install and the
`pm-export` fixture to lint clean, so a template or file-format change that
breaks a rule fails `just test`. When a skill's file format changes, change
its rule in the same commit.
`pm-docs-site` plans, builds, and checks a local Astro and Starlight site
that renders that export, built on the `@purview-dev/pm-docs-site` package
in `packages/pm-docs-site/`. Its spec is
`skills/pm-docs-site/references/spec.md`. A package site is four files
(`package.json`, `astro.config.ts`, `bun.lock`, `.gitignore`), and every
page, view, and module comes from the package; the skill states a
`Minimum package version` and `This skill reads schemaVersion N.`, never
the current package version. `skills/pm-docs-site/scripts/consumer.ts`
writes a package site (`write`) and migrates a site the old templates
rendered (`inspect`, `migrate`), deleting only the paths frozen in
`skills/pm-docs-site/references/template-files.md`; the skill ships no
site templates and no `site.ts`, only `templates/aspire/` (the AppHost
snippets). `scripts/validate.ts` fails when the package's
`SUPPORTED_SCHEMA_VERSIONS` (`packages/pm-docs-site/lib/schema-version.ts`)
lacks the export schema's `schemaVersion`, when the SKILL.md sentence names
another version, when the SKILL.md minimum is above the package's version
(SemVer order), when `packages/pm-docs-site/test/fixtures/planning.json`
does not validate against the schema, when `docs-site/` holds anything but
its four files, and when a copied Astro Components Kit file in
`packages/pm-docs-site/src/components/lib/` loses its MIT attribution, so
a schema change ships with the package change that reads it. The skill is
the one exception to the PM-root-only boundary: its build modes write the
site, as a step of the site item's `execute` stage (Non-interruption rule 9
in the managed section), and never commit.
`docs-site/` is this repository's package site: its dependency is
`"@purview-dev/pm-docs-site": "file:../packages/pm-docs-site"`, and its
options are in `astro.config.ts`. `just docs-check` builds the package
first, then installs the site, and runs `bun run check` and
`bun run build` there. A package change is verified by `just package-test`
(the package's tests, its browser tests, and the demo site) and
`just docs-check`.
`pm-item` edits single roadmap items; `pm-board` and `pm-roadmap` are the
task-board and full-roadmap views with move, add, and insert operations;
`pm-status` is a read-only summary or user-queue view; `pm-up-next` is a
read-only ordered queue. `pm-help` explains every skill and
diagnoses gaps in the install and PM state; when adding or changing a
skill, update its row in the `pm-help` skill guide and, if the skill
needs setup, a diagnosis check. Shared definitions (IDs, item fields,
owners, limits, session matching, timestamps), the Roadmap order and edits
rules, and the Challenge protocol, Persistence, and Asking-the-user rules
live in the managed section; the file formats, the git and commit rules,
the upgrade rules, Quick capture, and Reference legend live in
`skills/pm-setup/references/` (`formats.md`, `git.md`, `upgrade.md`,
`rules.md`), listed in the section's `## Rule files` index. Skills cite
them as `<pm-setup skill>/references/<file>: <Term>` and must not redefine
them; `just validate` fails on a missing file or an old-form citation.
The installed project's PM root (default `planning/`) contains `config.md`,
the source of truth for workflow handoffs. Keep skills framework-neutral
and change handoffs there rather than hardcoding a different framework into
the skills.

The shared rules merged by `pm-setup` are maintained in
`skills/pm-setup/references/AGENTS-section.md`. Its start/end markers bound
the section that setup replaces, and the version in that marker is the
skills version. Installed copies keep the same markers without a version,
because the version of record is `Rules version` in the consumer's
`config.md`: an agent file can be merged, rewritten, or stripped without
losing the record. Keep changes to the managed rules in this reference, not
in generated copies, and bump its marker version when the section changes;
`scripts/validate.ts` keeps `skills/pm-init/templates/config.md` equal to
it, and keeps the copy installed at the end of this file equal to it (run
`pm-setup`, or replace the section between the markers with the reference
minus the marker's `version=`). The rules and the skills carry the same version, and `pm-resume`,
`pm-rejoin`, and `pm-next` gate work on it: a consumer whose recorded rules
are older than its installed skills is asked to run `pm-setup` before work
resumes.

## Build, test, and lint

The skills have no build system; the docs-site package
(`packages/pm-docs-site/`) and the site built on it (`docs-site/`) are the
built and tested parts. Validation, Markdown linting, and the docs-site
check run locally and in CI (`.github/workflows/ci.yml`, which runs the
same `bun` commands as the `just` recipes). Markdown is linted with
`markdownlint-cli2`, using `.markdownlint-cli2.jsonc` (default rules, with
`MD013` disabled, `node_modules/` ignored at any depth):

- Install git hooks (requires `bun` and `lefthook`): `just install`
- Link this repository's skills into `.claude/skills/` and
  `.agents/skills/` (clears the old `pm-*` entries first; the links are
  gitignored): `just setup-skills`. `just setup-skills --cli` uses
  `bunx skills add ./ -y` instead, which copies the skills, so edits to
  `skills/` go stale until it runs again.
- Serve the project site: `just docs` (<http://localhost:4321>). Search
  works only on a build: `just docs-preview`. Build the package, then
  type-check and build the site: `just docs-check`.
- Open the demo site (`examples/demo/`, an invented plan that fills every
  view, built on the local `packages/pm-docs-site`): `just demo`. Check it:
  `just demo-check` (part of `just package-test`). Its
  `planning/planning.json` is derived: `just bump` refreshes it on a
  major, and
  `bun skills/pm-export/scripts/export.ts write --frozen --root examples/demo --pm-root planning/`
  after a demo PM edit.
- Test the skills' scripts (`pm-export`'s exporter, `pm-lint`):
  `just test` (part of `just lint-check`).
- Lint `planning/` against the PM file format: `just pm-lint` (fix the
  layout findings: `just pm-lint fix`; part of `just lint-check`).
- Lint all Markdown, validate skills, and test their scripts:
  `just lint-check` (auto-fix Markdown: `just lint-fix`)
- Validate only (`scripts/validate.ts`: frontmatter, README, managed-section
  and setup inventory, `pm-setup`'s skill counts against the shipped
  skills, markers, `pm-init` template placeholders, the export
  schema against its example, the `pm-docs-site` package's supported
  schema versions and fixture against the schema, the skill's minimum
  package version against the package's, the Astro Components Kit MIT
  attribution, the section installed in this file, `docs-site/` holding
  only its four files, and the package's licence copy and pinned versions
  in its docs): `just validate`
- Lint one file: `bunx markdownlint-cli2 skills/pm-next/SKILL.md`
- Adding a shipped skill: create `skills/<name>/SKILL.md`, then list it in
  the README table, the managed-section table, the `pm-setup` inventory, and
  the `pm-help` skill guide. `just validate` fails otherwise.
- A repo-local skill that must not reach a consumer lives in
  `.agents/skills/<name>/SKILL.md` and sets `metadata.internal: true`, which
  hides it from the `skills` CLI. `just validate` checks its frontmatter and
  requires the flag; it is exempt from the four consumer tables.
- A skill installed from another repository with the `skills` CLI (for
  example the purview.dev site skills) lives in `.agents/skills/` and is
  recorded in `skills-lock.json`, which is committed. The CLI never offers
  a skill listed in the source repository's lock, so it does not reach a
  consumer; `just validate` exempts it from the flag. Update it with
  `npx skills update`, never by hand.
- Bump the version: `just bump <part>` (`scripts/bump-version.ts`, on the
  SemVer helpers in `scripts/semver.ts`): `patch`, `minor`, `major`,
  `prepatch`, `preminor`, `premajor`, `prerelease` (each pre part takes
  `--preid <id>`, default `pre`), `release`, or `set <version>`. Raising
  the major (`major`, `premajor`) is a rules bump.
- Check the version against main: `just version-check`
  (`scripts/check-version.ts`).

Hooks are configured in `.config/lefthook.yml`: `pre-commit` runs
`pm-lint check --staged` on the staged `planning/` files, `commit-msg` runs
`bunx commitlint --edit {1}` (rules in `commitlint.config.mts`), and
`pre-push` runs `just lint-check` and `just version-check`.

Releases are driven by the `version` field in `package.json`, a SemVer 2.0
version, and its major is the rules/skills version: rules `version=18` ships
as `18.x.y`, and a prerelease of rules 19 as `19.0.0-pre.N`.

- `.github/workflows/release.yml` creates the `v{version}` tag and a GitHub
  release when `package.json` changes on `main`, and skips when the tag
  already exists. A prerelease version (`19.0.0-pre.1`) becomes a GitHub
  prerelease, never the latest release. Consumers who install from `main`
  get whatever `main` holds, prerelease or not.
- `.github/workflows/publish-pm-docs-site.yml` publishes
  `@purview-dev/pm-docs-site` to npm when `packages/pm-docs-site/package.json`
  changes on `main`, through npm trusted publishing (no token), then creates
  the `pm-docs-site-v{version}` tag and a GitHub release. It follows
  purview-dev/astroc4's release: it fails a non-SemVer version and a stable
  version off `main`, skips when that tag already exists or while the
  package is `private`, and skips a version already on npm.
  `scripts/workflows.test.ts` pins those rules. The package has its own
  version, outside the rules version: `scripts/check-version.ts` fails a
  package version that goes back, is not SemVer, or is already tagged.
  Never push a `pm-docs-site-v*` tag by hand; it makes that release skip.
- Versions only move forward in SemVer order: `2.4.2` → `2.4.3-pre.1` →
  `2.4.3-pre.2` → `2.4.3`, or `2.4.2` → `2.5.0-pre.1` or `3.0.0-pre.1`.
  From a stable version: `patch`, `minor`, `major` give the next stable
  version, `prepatch`, `preminor`, `premajor` start a prerelease of it.
  From a prerelease: `prerelease` counts up (`--preid rc` moves `pre` to
  `rc`), `release` drops the prerelease, `patch`, `minor`, or `major`
  release it when it is already that part's change (`2.5.0-pre.2` minor is
  `2.5.0`, as in npm), and a pre part starts a later prerelease line. The
  script refuses a tagged version, a prerelease of an already released
  version, and a skipped major.
- `scripts/validate.ts` keeps the versions equal, so the repository runs the
  release it ships: the `package.json` major,
  `skills/pm-init/templates/config.md`, `Rules version` in
  `planning/config.md`, and the section installed in this file all match the
  `version=N` marker. `pm-setup` writes the last two.
- `scripts/check-version.ts` compares the branch with the version on `main`
  (CI: the pull request base; pre-push: the merge base with `origin/main`).
  The version never goes back, and a bumped version has no `v{version}`
  tag. A pull request that changes `skills/**` must raise the marker past
  the one on `main`, so released rules are never changed in place. The one
  exception is an unreleased prerelease line: while `main` is
  `N.0.0-<pre>` and `vN.0.0` is not tagged, a skills change may stay on
  rules N if `package.json` moves forward (`just bump prerelease`, or
  `just bump release` to ship it). A pull request that touches nothing
  under `skills/` (docs, CI, scripts, package metadata, this file) keeps
  the rules version; it may keep `package.json` or move it forward within
  that major.
- `just bump major` or `just bump premajor` raises the marker, the config
  template, and `package.json` to `<N+1>.0.0` or `<N+1>.0.0-pre.1`; then
  run `pm-setup` to install the rules here. Every other part keeps the
  major and writes `package.json` only. The repository-only `release`
  skill (`skills/release/SKILL.md`) picks the part, bumps, and commits.
- Every skills change is a rules bump, so a consumer's `pm-resume` asks it
  to run `pm-setup` and the change reaches it. Add a `Version N` line to the
  upgrade notes in `skills/pm-setup/references/upgrade.md` when the rules
  themselves change.

## Repository conventions

- Keep each skill's directory name, YAML frontmatter `name`, and skill
  references consistent. Put user-facing workflow behavior in its
  `SKILL.md`; put reusable initial project files in `skills/pm-init/templates/`.
- Skills should use explicit triggers and guards, ordered steps, and fixed
  output templates. Preserve the lifecycle's handoffs and safety rules
  when changing an individual skill.
- Preserve the PM state model used by the templates and skills: roadmap
  IDs are `R-NNN` and never reused; `NOW.md` in the configured PM root
  holds the single active item; `ROADMAP.md` separates ordered `Next` from
  `Later`; and parked ideas each have their own inbox file.
- Every skill feature considers the docs site. When a skill adds or changes
  PM state, a file format, a setting, or a record a user would browse (items,
  briefs, risks, ADRs, and the like), its design states how `pm-docs-site`
  surfaces it: a view, a page, a list with grouping, filters, and search, a
  field on an existing view, or nothing, with the reason. Build the surface in
  the same item, or add a roadmap item for it before the item closes. New
  views go in `packages/pm-docs-site` (Not doing in `planning/STRATEGY.md`
  freezes the templates), as rich interactive React islands.
- Keep PM workflow actions bounded: PM skills operate on PM state in the
  main worktree, except a completion record on the item's branch, and commit
  only that PM root, as defined by *Committing PM state* in
  `skills/pm-setup/references/git.md`. They never commit code, specs, plans, or
  agent instruction files, and never push or merge. The only branch they
  create is the item's feature branch (`pm-next`), and they move between
  branches only as *Feature branches* in `git.md` allows: pull
  first with `--ff-only`, and stay put when the user asks, during an
  interruption, or while a pull request is pending.
  `pm-docs-site`'s build modes are the only skill steps that write code;
  keep them bounded by Non-interruption rule 9.
- Markdown follows the repository's configured markdownlint defaults.
  Long lines are allowed (`MD013` is disabled).

<!-- pm-skills:start -->
<!-- Managed by pm-setup. Edit outside these markers; content inside is replaced on upgrade.
     Installed copies keep this marker without a version. The version of record is
     `Rules version` in the PM root config.md, so editing or merging this file cannot lose it. -->

## Project management layer (`pm-*` skills)

This repo uses a thin project-management layer that sits above the
development workflow skills (currently Superpowers). It decides **which**
feature is worked on, **why**, and **who** does it. The workflow skills
decide **how** it is built.

The PM state directory is selected during `pm-setup` (default: `planning/`)
and recorded here. In these instructions, **PM root** means that
repository-relative directory. All PM state paths are relative to the
repository root.

- PM state directory: `planning/`

| Skill | Purpose | When it may run |
| --- | --- | --- |
| `pm-setup` | Install or upgrade these skills and this section | User asks |
| `pm-init` | Create the PM root, write `VISION.md`, seed the roadmap | User asks |
| `pm-resume` | Show where work stopped and the next action for the agent and the user; continue a pause and delete its file | Session start, after compaction, or user asks |
| `pm-rejoin` | Find the true position in the lifecycle from git and PM state, then rejoin at the right stage | Drifted or detached from the lifecycle, NOW.md disagrees with the work, user asks "where am I" |
| `pm-next` | Pick and claim the next claimable item on its own feature branch, hand off to design | No active item, user asks |
| `pm-park` | Capture an idea, bug, question, or inspiration without derailing | Any time (capture mode only during a workflow) |
| `pm-bug` | Capture a bug with the facts needed to fix it: symptom, expected and actual, reproduction, severity, and evidence | Any time (capture only during a workflow), user asks |
| `pm-risk` | Capture, add, update, re-rate, close, or remove one risk in the risk register, with its RAG status; turn a mitigation into a roadmap item | Any time (capture and view only during a workflow), user asks |
| `pm-adr` | Record, supersede, accept, deprecate, view, check, or import architecture decision records in the decisions folder | Any time (new, supersede, accept, view, and check during a workflow), user asks |
| `pm-engineering` | Show, add, change, or remove one technology or principle in the engineering file, or import them with their ADRs from another pm-skills repository | User asks (view only during a workflow) |
| `pm-shape` | Discuss, challenge, and flesh out one idea; decide park, roadmap, build, or drop | No active workflow, user asks |
| `pm-discover` | Analyse the existing product, its history and usage, or answer a product question | No active workflow, user asks |
| `pm-strategy` | Set vision, milestones, bets, and decisions; generate or re-plan the roadmap | User asks, or another PM skill recommends it |
| `pm-purview` | Recommend Purview (purview.dev) .NET tools only where they add value; ask about stack and scale for new projects | User asks, or `pm-init`, `pm-discover`, `pm-shape`, `pm-strategy` find a .NET need it covers |
| `pm-checkpoint` | Save state at a stopping point; suspend and resume an operation on the stack; close finished items on their branch | Session end, before compaction, stage end, user asks |
| `pm-pause` | Write the session's position (the step in progress, the open question, the next action) to the pause file, which `pm-resume` continues from and deletes | User asks to pause, including mid-workflow |
| `pm-revise` | Correct work that is not what the user wanted: rewind the active item, fix it in place, or open a revision item | User asks, or a `Done when` check fails, including mid-workflow |
| `pm-review` | Weekly triage of inbox and roadmap | User asks, or `pm-resume` says review is due |
| `pm-item` | Add, edit, drop, block, unblock, move (including position), reassign, or complete one roadmap item | User asks |
| `pm-board` | Show the task board; move, add, insert, or close one card | User asks |
| `pm-roadmap` | Show the full roadmap; move, add, or insert one item | User asks |
| `pm-status` | Show the summary or the user's queue (read-only) | User asks |
| `pm-export` | Write the machine-readable plan document and its schema with its script, check them against the schema and the Markdown, or query one value or ID | User asks, or a tool needs the plan as JSON (check and query only during a workflow) |
| `pm-lint` | Check the PM files against the **PM file format** rules, fix the layout ones, or print a pre-commit hook that checks them | User asks (check, rules, and hook only during a workflow); every PM commit runs it (`<pm-setup skill>/references/git.md`: Committing PM state, step 6) |
| `pm-docs-site` | Plan, build, extend, upgrade, or check the local, searchable project site that renders the export: board, roadmap, milestones, features, and the plan views | User asks (check only during a workflow); its build modes run in the execute stage of a docs-site item (rule 9) |
| `pm-up-next` | Show the ordered queue and the one next action (read-only) | User asks |
| `pm-help` | Explain the skills, find what is missing in the setup, recommend the next skill (read-only) | User asks (explain mode only during a workflow) |

State lives in the PM root (see `config.md` there). Handoffs to workflow
skills are defined in the **Handoffs** table in that `config.md`. To change
frameworks, edit that table. Do not edit the skills.

## Rule files

These rules live in `pm-setup`'s `references/` folder (`<pm-setup skill>`
is its installed folder; locations: `pm-setup` step 2, item 4). Read a
file when a step cites it. A missing file is a broken install: run
`pm-setup`.

| File | Holds |
| --- | --- |
| `upgrade.md` | Upgrading before work resumes, version notes, Rules version, Skills version, Legacy version |
| `formats.md` | Inbox file, Brief, Stack file, Pause file, Bug, Risk register, ADR, Engineering file |
| `git.md` | Committing PM state, Completion rides the branch, Feature branches, Main worktree, PM branch, Remote, Item branch, Pull latest, PM sync, PM base, Pending pull request, Claimed on a branch, Uncommitted PM state, Merged-unclosed, Drift |
| `rules.md` | Quick capture, Reference legend |

## Shared definitions

Every `pm-*` skill uses these definitions. The skills do not redefine them.

- **Rules:** this section. It lives in `AGENTS.md` or `CLAUDE.md`. Where a
  skill says "the rules", it means this section.
- **Limits:** read them from the Limits list in `<PM root>/config.md`
  every time. Never hard-code them. If a limit is missing (older installs),
  use the default from the `pm-init` template and state it as an
  `Assumption:`. `NOW.md` holds one item, so only one item is active at a
  time.
- **Current session:** the output of `git branch --show-current`. The
  `Session` field in `NOW.md` starts with a branch name. The session matches
  when the current branch equals that name. Empty output (detached HEAD)
  never matches.
- **Item IDs:** `R-NNN` (at least 3 digits). A new ID is the highest number
  found in `ROADMAP.md`, `NOW.md`, and `LOG.md`, plus 1. IDs are never
  reused. Every `LOG.md` line about a roadmap item includes its ID.
- **Item fields:** `Serves`, `Done when`, `Size`, and `Status` are
  required. `Milestone`, `Owner`, `Depends on`, `Brief`, `Paused
  checkpoint`, `Note`, and `Revisits` are optional. A missing `Owner` means
  `agent`; a missing `Depends on` means `none`; a missing `Revisits` means
  the item is not a revision.
- **Owner:** `agent` (the agent builds it through the workflow), `user`
  (only the user can do it: decisions, accounts, purchases, reviews,
  content), or `both` (the agent builds it with user input). `agent` and
  `both` items are claimed with `pm-next`. `user` items are never claimed;
  the user does them and closes them with `pm-item done`.
- **Claimable:** an item in `## Next` whose `Status` is `ready` or
  `paused`, whose `Owner` is `agent` or `both`, and whose every
  `Depends on` ID appears in `## Done` in `LOG.md`.
- **Completion record:** the PM writes that close an item: its `## Done`
  line in `LOG.md`, `NOW.md` set to idle, its removal from `ROADMAP.md`, the
  brief's `Status: done`, and its milestone's `Status: done (<date>)` when
  it is the last open item of that milestone. `pm-checkpoint` (`done`)
  writes it for the active item; `pm-item` (`done`) for any other.
  `pm-checkpoint` (`done`) runs the principles command checks first and
  writes nothing when one fails, and also records, for a `Note` naming a
  Purview package found in a manifest, its technology entry in
  `ENGINEERING.md` (ADR-014). It is committed on the item's
  branch, inside the item's pull request, before CI runs
  (`<pm-setup skill>/references/git.md`: Committing PM state, Completion
  rides the branch).
- **Unmerged completion:** a **Completion record** whose branch has not been
  merged. It is reversible: `pm-revise` (`fix-in-place`) removes the
  `## Done` line and restores `NOW.md` at `execute`, and the fix re-runs the
  finish order on the same pull request.
- **Named reference:** an ID written with the words that identify it, so
  the user never has to look a bare ID up. In a list, board, roadmap, or
  status it is `<ID> <title>`; in a question, choice, or change line it is
  `<ID> <title> (owner, size, status)`, `RK-NNN <title> (<RAG>)` for a
  risk, `ADR-NNN <title> (<status>)` for an ADR, or `EP-NNN <title>` for a
  principle; a technology is named by its name. Every skill prints one
  wherever its output names an ID. A bare ID appears only in a literal
  command the user types (`pm-item done R-009`), a file line such as
  `LOG.md`, or a commit message.
- **Optional files:** `STRATEGY.md`, `briefs/`, and `research/` in the PM
  root may be missing in projects initialised before version 4, and
  `RISKS.md` in projects initialised before version 12. `decisions/` may be
  missing in projects initialised before version 21, and so may
  `ENGINEERING.md`. Skills that read them
  treat a missing file as empty. Skills that write them create them.
- **Risk IDs:** `RK-NNN` (at least 3 digits), separate from item IDs. A new
  ID is the highest `RK` number in `RISKS.md` (all three sections), plus 1.
  IDs are never reused.
- **Decisions folder:** `<PM root>/decisions/`, an **Optional file** (a
  missing folder means no ADRs). Holds `README.md` and one file per ADR.
- **ADR IDs:** `ADR-NNN` (at least 3 digits), separate from item and risk
  IDs. A new ID is the highest `ADR` number in the folder plus 1. Never
  reused: a deprecated or superseded ADR keeps its file.
- **Decision split:** product decisions (whether and what) go in
  `STRATEGY.md` `## Decisions` and briefs; technical decisions in ADRs; one
  item's detail in its spec, which names the ADR IDs it writes or follows.
- **Principle IDs:** `EP-NNN` (at least 3 digits), separate from the other
  IDs. A new ID is the highest `EP` number in `## Principles` and
  `## Removed`, plus 1. IDs are never reused. A technology has no ID; its
  name is unique in `## Technology`.
- **Read before deciding:** any session, inside the lifecycle or not, reads
  the accepted ADR titles in the decisions folder before a technical
  decision, follows them, or supersedes one through `pm-adr`.
- **Every design handoff** (`pm-next` step 10, and a resume, `pop`,
  `rewind`, or `rejoin` into design) lists the accepted and proposed ADRs
  (named references) from the decisions folder, or says there are none,
  and tells the design stage to read the ones its decision touches before
  proposing approaches, to record each architecture decision the spec
  makes with `pm-adr new` or `supersede`, and to name the ADR IDs in the
  spec.
- **Every plan handoff** (`pm-checkpoint` `stage` into plan, `pm-next`
  resuming a `Paused checkpoint` at `plan`, and a resume, `pop`, `rewind`,
  or `rejoin` into plan) lists, in this format:

  ```markdown
  - ADRs: <ADR-NNN <title> (<status>), ... | none>
  - Principles: <EP-NNN <title>: <Rule> (Check: <command | review>); ... | none>
  - Cite the EP and ADR IDs in the tasks they constrain; put each command check in the plan's verification steps.
  ```

  `ADRs` is every `ADR-NNN` the spec names, as named references with their
  status, or `none`. `Principles` is every principle in `ENGINEERING.md`
  whose `Applies to` is `all` or matches a path or glob the spec names, as
  `EP-NNN <title>: <Rule> (Check: <command | review>)`, or `none`; a
  missing `ENGINEERING.md` is `none`. A path the spec names is any
  repository-relative path or glob it gives, backticked or in a file
  table; a glob matches when any named path falls under it, and a glob the
  spec names matches an `Applies to` glob when the two can match a common
  path. A spec naming
  no paths gets only `all` principles, and the list says so (ADR-013).
- **RAG:** a risk's red, amber, or green status. It is derived from
  Likelihood and Impact, scored `low` 1, `medium` 2, `high` 3, by their
  product: 6 or more is `red`, 3 or 4 is `amber`, 2 or less is `green`. An
  override sets another value and records why in `RAG override`; without
  one, `RAG` always equals the derived value, and `pm-risk` recomputes it
  whenever Likelihood or Impact changes. `Status: accepted` and `closed` keep
  their RAG for the record.
- **Revision:** work that was built and is not what the user wanted.
  `pm-revise` records it in the brief's `## Revisions` and the `NOW.md`
  checkpoint while the item is open, or as a new roadmap item whose
  `Revisits` names the original once that item is in `## Done` in
  `LOG.md`. A revision never reopens a `Done` line, except an **Unmerged
  completion**, whose line is removed so the same pull request can finish.
- **Open inbox count:** inbox files, excluding `README.md`, whose
  `Reviewed` is `never` or older than the last review, plus files with
  `Discuss: yes`.
- **Timestamps:** local time. In bash or zsh, run
  `date "+%Y-%m-%d %H:%M"`. In PowerShell, run
  `Get-Date -Format "yyyy-MM-dd HH:mm"`. Use the one that matches the shell
  in use. For a date only, use the first 10 characters.
- **Review due:** true when the days since `Last review` are at least the
  review cadence, or the open inbox count is at least the inbox threshold.
  If `Last review` is `never`, only the inbox threshold applies.
- **Export file:** `<PM root>/planning.json`, written only by `pm-export`
  (with its script, `scripts/export.ts`, when Bun is installed), either
  when it runs or as the export refresh of a PM commit
  (`<pm-setup skill>/references/git.md`: Committing PM state). It is **derived**: the Markdown files are the
  state, and the export is a projection for other tools. Never hand-edit it
  and never read it as PM state; when the two disagree, the Markdown is
  correct. It is created on first use and committed like any other PM file.
- **Export schema:** `<PM root>/planning.schema.json`, the JSON Schema of
  the **Export file**, refreshed from `pm-export`'s
  `references/planning.schema.json` on every write. `schemaVersion` in the
  export and the schema's const change together when the format changes.
- **PM file format:** the layout and schema every PM file follows, written
  as checkable rules in `pm-lint`'s `references/rules.md`. Formatting: one
  level-1 heading first, blank lines around headings, lists, and code
  fences, `-` bullets, no trailing spaces or tabs, one final newline. Schema:
  each file's sections, fields, and values as these Shared definitions and
  the `pm-init` templates define them, and the references between files
  (IDs never reused, `Depends on`, `Serves`, `Milestone`, derived RAG).
  Every skill that writes a PM file writes it to these rules, and a PM
  commit lints what it commits. `pm-lint fix` changes layout only; any
  other finding is corrected by the skill that owns the file. A repository
  may run `pm-lint check --staged` as a pre-commit hook.
- **Docs site:** the optional local Astro site that `pm-docs-site` builds
  from the `@purview-dev/pm-docs-site` package. It reads the **Export
  file** only, never writes the PM root, and is code, not PM state: its
  files are committed by the workflow that builds them. A site whose
  package does not read the export's `schemaVersion` fails its build until
  `pm-docs-site upgrade` runs.

## Roadmap order and edits (mandatory)

`ROADMAP.md` has two sections: `## Next` (ordered, at most the max in
`config.md`) and `## Later` (grouped by milestone where one is set). An
item's position is the order of its `### <ID> <Title>` block in its
section. In `Later`, milestone groups follow the order in `STRATEGY.md`,
with `Unassigned` last. IDs never change and are never reused when an item
moves.

The edit skills `pm-board`, `pm-roadmap`, `pm-item`, `pm-review`,
`pm-strategy`, `pm-checkpoint`, `pm-next`, `pm-bug`, `pm-revise`,
`pm-risk` (mitigate), and `pm-docs-site` (plan) apply these operations. The
view skills `pm-status`, `pm-board`, `pm-roadmap`, and `pm-up-next` read
the same state and render it without changing the order or writing.

- **Position:** `top`, `bottom` (the default), `before <ID>`, or
  `after <ID>`. `before` and `after` name an item in the destination
  section.
- **move `<ID>` `<next|later>` [`<position>`]:** change section and
  position in one step. Keep every field, including `Status`; a plain
  `move` never unblocks an item or marks it ready. `unblock` is a separate
  operation, run by the board's `Waiting -> Next` column move. In `Later`,
  keep the item under its `Milestone` group.
- **add `<title>` [`<next|later>`] [`<position>`]:** create one item with a
  new ID, the required fields, and `Status: ready`. The default is the
  bottom of `Later`, under its milestone. Apply Challenge protocol checks
  1, 2, and 5.
- **insert `<ID>` `<before|after>` `<ID>`:** move an existing item within
  its section. It is a `move` that leaves the section unchanged.
- **Board columns:** `Next -> Now` is `pm-next` (claim);
  `Now -> Next` is `pm-checkpoint` (switch); `Next -> For you` and
  `For you -> Next` change `Owner`; `Next -> Waiting` is `block` or
  `depends`; `Waiting -> Next` is `unblock`; `-> Done` is `pm-checkpoint`
  done for the active item or `pm-item done` for a user task, and its
  Completion record is committed on the item's branch. `Done` is
  history in `LOG.md`: a done item returns only as a new item with a new
  ID.
- **Full Next:** when a move, insert, or add would put `Next` over the max,
  move the bottom item of `Next` to the top of `Later` in the same
  operation and name it in the output. Never exceed the max and never drop
  an item.
- **Active item:** the active item is in `NOW.md`, not in `ROADMAP.md`.
  Move it with `pm-checkpoint` (switch). No board or roadmap edit writes
  `NOW.md`.
- **Preserve fields:** keep every field the operation does not change,
  including `Brief`, `Paused checkpoint`, `Note`, and `Revisits`. Dependency
  and cycle checks apply whenever `Depends on` changes.
- **Confirm, then commit:** a view writes nothing. An edit shows one line
  (`R-012: Later -> Next top`), asks one choice question when it changes
  order, removes an item from `Next`, or adds an item, then applies it and
  makes one PM commit (`<pm-setup skill>/references/git.md`: Committing PM state).

## Non-interruption rules (mandatory)

These rules override any general instruction to invoke skills eagerly,
including Superpowers' `using-superpowers` rule ("invoke any skill that
might apply"). That rule does **not** apply to `pm-*` skills, except
`pm-park` in capture mode.

1. **An active workflow owns the session.** A workflow is active when any
   skill in the Handoffs table, or `systematic-debugging`,
   `test-driven-development`, or `verification-before-completion`, has
   started and not finished. It stays active until it finishes or the user
   explicitly says "stop" or "pause".
2. **No PM skill starts automatically during an active workflow.** PM skills
   run only:
   - when the user names them or asks for what they do, or
   - at session start or after compaction (`pm-resume`), or
   - immediately after a design or plan handoff skill completes
     (`pm-checkpoint`, stage update only), or
   - as the item's completion step, after the execute stage passes its
     `Done when` checks and before the finish step pushes the branch
     (`pm-checkpoint`, `done` only), or
   - when the user asks to pause the session (`pm-pause`), or
   - when the agent parks its own finding (`pm-park`, capture mode), or
   - when the user or the agent names a risk (`pm-risk`, capture mode), or
   - when the workflow records or accepts a technical decision (`pm-adr`
     `new`, `supersede`, `accept`).
3. **Mid-workflow, the only permitted PM writes are `pm-park` and
   `pm-risk` in capture mode, `pm-adr` (`new`, `supersede`, `accept`), and
   `pm-checkpoint` (`push`, `pop`) when the user asks to suspend or resume
   an operation.** `pm-park` writes one inbox file and `pm-risk` one risk
   in `RISKS.md`, each replies with one line, then the exact step that was
   in progress resumes; `pm-adr` writes one or two ADR files and replies
   `Recorded ADR-NNN <title> (<status>).`; `push` writes one stack entry,
   `pop` restores the top entry, and both reply in one line before the
   interrupted step resumes. No discussion, no evaluation, no follow-up
   questions for any of them, and `pm-adr` never commits. `pm-park` and
   `pm-risk` run as a **Quick capture** (`<pm-setup skill>/references/rules.md`), in the
   background when the agent can. A capture the user types while the agent
   works is handled between tool calls and never ends the step in
   progress. If the user wants to discuss the
   idea, set `Discuss: yes`; it is discussed later with `pm-shape`. A
   captured risk keeps `Reviewed: never` until `pm-risk` reviews it. The
   read-only exceptions: `pm-help` may answer a question about a skill in
   explain mode, without reading PM state; `pm-rejoin` may run in `locate`
   mode; `pm-export` may run in `check` or `query` mode, `pm-lint` in
   `check`, `rules`, or `hook` mode, `pm-docs-site` in `check` mode, and
   `pm-adr` in `view` or `check` mode, and `pm-engineering` in `view`
   mode; and
   `pm-status`, `pm-board`, `pm-roadmap`, `pm-up-next`, and `pm-risk`
   (`view`) may render their view when the user explicitly asks for it. None of them may add, move, insert, close,
   or reorder anything during a workflow. In every case the step in
   progress resumes afterwards. The PM write exceptions are rule 8
   (`pm-revise`), rule 10 (`pm-checkpoint` push and pop), the stage update in
   rule 2 (`pm-checkpoint` after a design or plan handoff), the
   completion step in rule 2 (`pm-checkpoint` `done`, on the item's branch
   before the finish step), and `pm-pause` when the user asks to pause,
   which ends the workflow at its step (rule 1) and writes the **Pause
   file**; rule 9 covers the docs site, which is not PM state.
4. **If the user names another PM skill mid-workflow**, do not run it. Ask
   one choice question: `<skill> is at <step>. When should <pm-skill> run?`
   with the options `After <skill> finishes (recommended)` and `Pause now
   and run it`. If the user picks pause, run `pm-checkpoint` (pause), then
   the requested skill. Otherwise continue the step in progress.
5. **New ideas during a workflow go to `pm-park`, never to `brainstorming`
   or `pm-shape`.** Discussing an idea starts from `pm-shape`. Designing a
   feature starts only from `pm-next`.
6. **PM state skills write only inside the PM root.** They write in the
   main worktree, except a Completion record, which is written in the
   worktree that holds the item's branch (`<pm-setup skill>/references/git.md`: Completion rides the
   branch). `pm-setup` may also edit only the managed section in the
   selected agent instructions file, the `Rules version` line in
   `<PM root>/config.md`, during an upgrade, the item fields of an
   active `NOW.md` (`pm-setup` Step 5, item 5), and the merge driver: the
   `<PM root>/planning.json merge=pm-export` line in `.gitattributes` and
   the `merge.pm-export` git config (`pm-setup` Step 5, item 6).
   PM state skills never:
   - edit source code, spec, or plan files,
   - create or remove worktrees, or create branches other than the **Item
     branch** that `pm-next` creates,
   - `stash`, `reset`, `merge`, `push`, `rebase`, or `cherry-pick`, except
     the PM branch moves of **PM sync** named below,
   - switch branches, except the moves that the Feature branches rules
     name,
   - stage or commit anything outside the PM root.

   The only state-changing git commands a skill runs are the `add` and
   `commit` of one PM commit (`<pm-setup skill>/references/git.md`: Committing PM state), and the
   `fetch`, `pull --ff-only`, `switch`, and `switch -c` of a branch move
   (`<pm-setup skill>/references/git.md`: Feature branches). **PM sync** may also run `merge --ff-only`,
   `branch -f`, `reset --keep`, `reset --soft`, `commit-tree`, and
   `hash-object -w` on the PM branch, and `config` for its merge driver;
   nothing else runs them.
   Read-only git (`status`, `log`, `branch`,
   `worktree list`, `diff`, `show`, `rev-parse`, `rev-list`) is always
   allowed.
7. **Other sessions' claims are read-only.** If the `Session` in `NOW.md`
   does not match the current session, treat that item and its files as
   read-only. Inbox files are one-file-per-idea so parallel sessions never
   conflict.
8. **`pm-revise` may interrupt a workflow to correct it.** It is the only
   skill that may interrupt a workflow **to correct work**, and only when
   the user names the behaviour that is wrong or asks to revise it. The
   order is fixed: record the scope, then `pm-checkpoint` (`pause`), then
   correct. The interrupted step is never resumed silently; the user
   chooses `rewind`, `fix-in-place`, `new item`, or `park` (`pm-revise`).
   `pm-bug` and every other edit skill still follow rule 4.
9. **`pm-docs-site` build modes are a step of the workflow, not a PM
   skill.** `scaffold`, `extend`, and `upgrade` write the **Docs site**,
   which is code. They run only in the `execute` stage of the active item
   whose `Note` names `pm-docs-site`, in the session that owns it, on a
   branch other than the PM branch, when the plan step or the user names
   them; rule 4's question does not apply. They write only the site
   folder's four files, the `Docs` group in the `justfile`, and the
   AppHost files the Aspire step edits on the user's yes, and run `bun add`
   of the package in the site folder. They never write the PM root, and
   never stage, commit, push, or create branches: the workflow commits
   their files.
   `pm-docs-site` `plan` and `check` are PM skills and follow rules 2 to 6.
10. **`pm-checkpoint` push and pop suspend and restore an operation.** When
    the user asks to stack, suspend, pause-and-restore, or handle an
    emergency, `push` writes one stack entry and idles `NOW.md`; it may run
    mid-workflow. `pop` restores the top entry and hands back to its stage;
    it runs when the workflow that replaced the suspended operation has
    finished. Both write PM state and reply in one line. They do not
    correct work (rule 8) and do not capture ideas (`pm-park`). Only one
    item is active: `push` is how the session is freed for the emergency
    without losing the suspended operation.

## Bounded operations (mandatory)

One skill run is one operation. It writes only the files and fields its
mode names, and it never widens its scope to cover a problem it finds.

When a problem blocks the operation, do not widen it. Use the stack:
`pm-checkpoint` (`push`) suspends the operation, the problem is handled as
its own operation (`pm-bug`, `pm-revise`, or a workflow step), then `pop`
returns to the suspended operation at its checkpoint. Nothing is lost, and
the original operation finishes under its own scope. An emergency is never
a reason to skip the `Done when` check, the completion record, or a PM
commit.

## Challenge protocol (mandatory)

Every idea, feature, roadmap item, vision line, milestone, bet, or priority
order is challenged before it is accepted. This applies equally to ideas
from the user and to the agent's own proposals. It applies in `pm-init`,
`pm-shape`, `pm-discover`, `pm-strategy`, `pm-purview`, `pm-review`,
`pm-item` (add and edit), `pm-board` and `pm-roadmap` (add),
`pm-next` (before claiming), `pm-bug` (duplicate, severity, and impact),
`pm-revise` (the scope of the rework), `pm-risk` (add, re-rating, and
mitigate), `pm-engineering` (add and change), and `pm-docs-site` (plan).
It never applies to `pm-park` or `pm-risk` capture during a workflow.

1. **Problem:** what problem, for whom, and what evidence shows it exists
   (code, data, user reports, `LOG.md`). If there is none, say so.
2. **Fit:** which `V` line and milestone it serves. Flag any conflict with
   `Out of scope` in `VISION.md` or `Not doing` in `STRATEGY.md`, and any
   earlier drop in `LOG.md`.
3. **Alternatives:** at least two, always including "do nothing" and a
   smaller version. State which one wins and why.
4. **Ramifications:** data and migrations, security and privacy,
   performance, user experience, operations and cost, maintenance,
   dependencies on and from other items, and reversibility. Name the
   concrete effect or write `none found`.
5. **Cost:** size, and which item in Next it delays.
6. **Assumptions:** what must be true, and the signal that would show it
   is wrong.
7. **Agent proposals:** before recommending anything, state the strongest
   argument against it.

How to challenge:

- Make each challenge a concrete claim with evidence (`src/billing.ts`
  has no tenant column), not a vague doubt.
- Scale it: size `S` with a clear problem needs checks 1, 2, and 5 only;
  size `M`, `L`, and anything strategic needs all of them.
- Put each material challenge to the user as a choice question. Record the
  challenge, the answer, and the reason in the file being written.
- Accept the user's decision once it is made. Do not raise the same
  challenge again unless new evidence appears; then cite it.

## Persistence (mandatory)

PM files are the only memory that survives compaction and new sessions.

- **Write-through:** write every decision, answer, and status change to
  its PM file in the same turn it is made, before replying. Never hold PM
  decisions only in the conversation, and never batch them to the end of a
  discussion.
- **Every discussion has a file.** Shaping writes the brief after each
  answer. Discovery writes the research report as findings arrive.
  Strategy writes `STRATEGY.md` after each approved section.
- **Open questions are written down:** in the brief's `## Open questions`,
  or in the `Open question` line of the `NOW.md` checkpoint.
- **Files win.** At session start or after compaction, read the PM state
  (`pm-resume`) before acting on PM matters. If recalled conversation
  content contradicts the files, the files are correct.
- Before a session ends, or when context is about to be compacted, with an
  item active, run `pm-checkpoint` (pause).
- When the user asks to pause the session, run `pm-pause`. It also covers
  a PM operation or question in progress with no item active, and
  `pm-resume` continues from its **Pause file**, then deletes it.

## Context budget (mandatory)

One item is one feature or change, and one item is one context. The PM
files carry the state, so a session never needs the conversation that
built the previous item.

- **One item per context.** Claim the item with `pm-next` and finish it
  with `pm-checkpoint` (`done`) in the same context. That output ends with
  a new session (`/new` or `/clear`) before the next claim; the completion
  and its handoff are all the next session reads. Never start a second
  item to avoid losing the first: `pm-checkpoint` (`pause`) first.
- **Stage boundaries drop exploration.** When a design or plan handoff
  skill completes, `pm-checkpoint` (`stage`) records the spec or plan path
  and the next stage reads that file instead of the conversation that
  produced it. Do not carry a design discussion into execute.
- **Read the named files only.** A skill reads the files its mode names
  plus the Shared definitions entries it uses. Never read `planning.json`
  as PM state, the whole of `LOG.md`, briefs or `research/` the mode does
  not name, or a whole skill file when one section answers the question.
- **Read the named parts only.** Use `grep` or a line range to reach the
  one item, risk, milestone, or brief entry a step needs. Do not page a
  whole roadmap, risk register, or log into context.
- **Write the template only.** Output holds the skill's fixed sections,
  not a recap of the conversation, the plan, or the brief. Give the one
  next action and stop.
- **Compaction.** With an item active, run `pm-checkpoint` (`pause`)
  before compaction or session end. After compaction, `pm-resume` reads
  the files; recalled conversation is discarded, and the files win.

## Asking the user (mandatory)

- **Every question uses the agent's interactive question tool** (for
  example `AskUserQuestion` in Claude Code, or the `question` or
  `ask_user` tool in other agents). This includes open-ended questions.
- Offer 2 to 4 options. Put the recommended option first and add
  `(recommended)` to its label. Label each option with the action or
  answer it stands for ("Drop R-004", "Add to Next"), not a bare keyword.
  Rely on the tool's built-in free-text entry for custom answers; if the
  tool has none, add a `Type something` option.
- For open-ended questions, draft 2 or 3 likely answers from the
  repository and PM state and offer them as options. The free-text entry
  covers anything else.
- Make each question stand on its own. The dialog may hide earlier text,
  so include the ID, title, or fact the user needs to decide.
- **Name what you reference.** Never ask about a milestone, item, risk,
  bet, `V` line, brief, or inbox file by ID alone. Print a `## For this question`
  legend (Communication contract) above the question, listing each ID it
  names with the words needed to decide it (`<pm-setup skill>/references/rules.md`: Reference
  legend). A range lists every member and a position lists its neighbours,
  so `Move R-005 after R-010?` and `Re-plan M1 to M4?` are never asked
  without them. Keep it to the IDs the question uses; do not print the
  whole roadmap.
- **Offer a way to see more.** Add one escape option after the decision
  options; it does not count towards the 2 to 4 and is never an answer.
  `Explain <ID>` when the question names IDs, `Show the roadmap` for a
  milestone, focus, or ordering question, `Show the board` for an owner,
  column, or "what is in progress" question. On `Explain <ID>`, print that
  item's, risk's, or milestone's full block from its file (`ROADMAP.md`,
  `RISKS.md`, `STRATEGY.md`, `LOG.md`, or the brief) — every field, and for a milestone
  its exit criteria and its items — then ask the same question again with
  the same options. On `Show the roadmap` or `Show the board`, run that
  read-only view (`pm-roadmap`, `pm-board`), then ask the same question
  again. Neither changes state. Where the tool caps the option count, keep
  two decision options and the escape option.
- Ask one decision at a time. Up to 4 independent questions may share one
  prompt when the tool supports it. A question that depends on an earlier
  answer waits for it.
- Use multi-select when the choices are not exclusive, for example which
  findings to park.
- **Never** print lettered or numbered choices for the user to type, and
  never ask the user to reply `yes`, `ok`, `approve`, `a`, or any other
  keyword to continue. If no question tool exists, ask one plain-language
  question and accept a free-form answer.

## Communication contract (all `pm-*` output)

Output must be literal, predictable, and immediately actionable.

- Lead with the answer or the action. No preamble, no praise, no recap.
- Give **one** next action. Offer at most 2 alternatives only when a
  decision is required, and mark one as recommended.
- Every task states **Done when** as observable checks (a test passes, an
  endpoint returns 200, a file exists).
- Use exact file paths, commands, and IDs. No vague verbs ("look into",
  "consider", "maybe"). No idioms.
- **Name every ID.** Write a named reference (Shared definitions) wherever
  output names an item, risk, milestone, bet, or `V` line. A bare ID is
  never a description: the words that identify it go beside it in the
  same line, table row, option, or change line.
- Use the skill's fixed template with the same headings in the same order
  every time. Omit empty optional sections. Do not invent new sections.
- Keep to the Context budget: output the template only, and do not restate
  the plan, brief, or conversation.
- Before a question that names IDs, print the `## For this question` legend
  (Asking the user). It is the only section a question adds.
- **Show before discussing.** When output discusses, compares, challenges,
  or proposes a change to `V` lines, milestones, bets, or items (shaping,
  strategy, review, reordering, re-planning) and names them by ID, print a
  `## For this discussion` legend first (`<pm-setup skill>/references/rules.md`: Reference
  legend), before any sentence that uses the IDs. One legend covers the
  discussion; print it again only for IDs it does not list. A question in
  the same output reuses it instead of adding `## For this question`.
- At most 5 bullets per section, except boards, tables, and lists that a
  skill's template defines as complete. At most 3 sentences per paragraph.
- State any assumption explicitly as `Assumption: ...`.
- Flag scope changes explicitly as `SCOPE CHANGE: ...`. Never expand scope
  silently; park the extra work instead.
- Neutral wording about progress. Report facts (counts, dates), not
  judgements.

<!-- pm-skills:end -->
