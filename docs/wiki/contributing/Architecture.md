# Architecture

How the skills, their shared rules, the exporter, the linter, and the docs-site package fit
together. Read it before changing a skill, a file format, the export, or the managed section.

## Overview

This repository packages project-management workflows as reusable agent
skills. Each `skills/pm-*/SKILL.md` defines a skill's trigger, guardrails,
steps, observable Outcome, and output format. A skill is complete only
when its scoped outcome has evidence from actual artefacts, checks or
observations. The shared completion gate validates current file evidence;
semantic checks still use the applicable validators and receipts.
Questions reuse canonical requirements, decisions and checkpoint state.
Brainstorming compares substantive alternatives before convergence; large
ideas become independently valuable, prioritised slices with scope, owner,
dependencies and repeatable Done when checks. `pm-init` supplies the templates for the state
those skills manage in a consuming repository.

This repository dogfoods its own skills. `planning/` is its live PM state,
created by `pm-init` and changed only through the `pm-*` skills (the rules
in the managed section of `AGENTS.md`); `skills/pm-setup/references/pm-init/templates/` stays
the consumer template. The managed section at the end of `AGENTS.md` is
installed by `pm-setup` from `skills/pm-setup/references/AGENTS-section.md`,
and `docs-site/` is the project site that `pm-docs-site` builds from
`planning/planning.json`. Run `just setup-skills` once per clone so the
agents working here load `skills/pm-*` directly.

## The skill lifecycle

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
snapshot in `skills/pm-help/references/pm-purview/references/catalogue.md`; refresh that
snapshot from `https://purview.dev/llms.txt` when Purview releases change.
`pm-adr` records, supersedes, accepts, or imports the architecture decision
records in the decisions folder, and `pm-engineering` records the technologies
and principles (`EP-NNN`) in `ENGINEERING.md`; every design and plan handoff
cites them. `pm-docs-site` plans, builds, extends, maintains, and checks the
local site described in [The docs site](#the-docs-site).

Which of these a request needs — a lifecycle item, or maintenance that runs
beside one — is decided by the work class in
`skills/pm-setup/references/proportionality.md`: maintenance (dependency and
tooling upgrades, CI, generated artefacts, documentation, a pm-skills update, a
docs-site package upgrade) runs directly on the current branch without a
roadmap item, a milestone, a plan or a feature branch, and leaves an active item
and its checkpoint untouched.

`pm-item` edits single roadmap items; `pm-board` and `pm-roadmap` are the
task-board and full-roadmap views with move, add, and insert operations;
`pm-status` is a read-only summary or user-queue view; `pm-up-next` is a
read-only ordered queue. `pm-help` explains every skill and
diagnoses gaps in the install and PM state; when adding or changing a
skill, update its row in the `pm-help` skill guide and, if the skill
needs setup, a diagnosis check.

## Shared rules and handoffs

The managed section holds only what every session needs: the skill table,
the `## Rule files` index, and the performance budgets (ADR-023).
Everything else lives in `skills/pm-setup/references/rules.md`: Shared
definitions (IDs, item fields, owners, limits, session matching, timestamps,
Quick capture, Reference legend), Read before deciding, the Non-interruption
rules, Roadmap order and edits, the Challenge protocol, Persistence, Context
budget, Asking the user, the Communication contract, and the
Non-interruption detail. Every PM skill reads that file once per session (a
quick write reads only the sections it cites). The definitions only some
skills need live in `definitions.md`; the file formats, the git and commit
rules, and the upgrade rules live beside it in `formats.md`, `git.md`, and
`upgrade.md`; what counts as maintenance, and how it runs during an active
workflow, is `proportionality.md`.
Skills cite them as `<pm-setup skill>/references/<file>: <Term>` and must
not redefine them; `just validate` fails on a missing file, an old-form
citation, or a section over 15,000 characters.

The shared recovery policy in `skills/pm-setup/references/recovery.md` and
pure `scripts/recovery.ts` registry (integrated into the boundary gate)
apply across native and configured handoffs. The controller uses existing
operations, checkpoint and verification mechanisms; it never grants
permissions, runs corrective commands from the registry itself, or creates
a new workflow state schema.

The installed project's PM root (default `planning/`) contains `config.md`,
the source of truth for workflow handoffs and the other settings (Limits,
Commits, Interaction, Landing). `pm-init` confirms a bundle of defaults
or selected deviations; `pm-setup` can set, update, or reset settings
later, using `skills/pm-setup/references/configuration.md` and
`skills/pm-setup/scripts/config.ts`. Keep skills framework-neutral and change
handoffs there rather than hardcoding a different framework into the skills.

## The managed section

The section `pm-setup` merges is maintained in
`skills/pm-setup/references/AGENTS-section.md`. Its start/end markers bound
the section that setup replaces, and the version in that marker is the
rules version. Installed copies keep the same markers without a version,
because the version of record is `Rules version` in the consumer's
`config.md`: an agent file can be merged, rewritten, or stripped without
losing the record. The section is an index (ADR-023): the rules themselves
live in the rule files beside it, which every skill reads by name (ADR-020).
Keep rule changes in those files, not in generated copies, and raise the
marker on any change under `skills/` (`just bump major`); `scripts/validate.ts` keeps
`skills/pm-setup/references/pm-init/templates/config.md` equal to it, and keeps the copy
installed at the end of `AGENTS.md` equal to it (run
`pm-setup`, or replace the section between the markers with the reference
minus the marker's `version=`). The rules and the skills carry the same
version, and `pm-resume`, `pm-rejoin`, and `pm-next` gate work on it: a
consumer whose recorded rules are older than its installed skills is asked
to run `pm-setup` before work resumes.

The part of `AGENTS.md` above the managed section is an index of these
pages and stays at 3,000 characters or less; `just validate` fails above
it, or when a page here is missing from the index (ADR-021).

## The export

`pm-export` owns `skills/pm-docs/references/pm-export/references/planning.schema.json`, the
contract for the `<PM root>/planning.json` it writes. The export is derived
output, so the schema, its `schemaVersion`, and
`skills/pm-docs/references/pm-export/references/planning.example.json` change together;
`scripts/validate.ts` fails when they drift, and validates the example and
the docs-site fixture against the schema. `skills/pm-docs/references/pm-export/scripts/` is the
exporter the skill runs: `planning.ts` is the field map as code (Markdown to
document), `schema.ts` a dependency-free validator for the keywords the
schema uses, and `export.ts` the CLI (`write`, `check`, `validate`, `get`,
`find`, `summary`). A format change edits the schema, the example, the
SKILL.md field map, and `planning.ts` together, and `just test` runs
`export.test.ts` against the synthetic repository in
`skills/pm-docs/references/pm-export/scripts/__fixtures__/repo/`.

## The PM file format

`pm-lint` owns the **PM file format** (managed section): the rules are in
`skills/pm-docs/references/pm-lint/references/rules.md` and their code in
`skills/pm-docs/references/pm-lint/scripts/` (`rules.ts` the catalogue, `format.ts` the
Markdown subset, `structure.ts` the per-file schemas and cross-file
references, `lint.ts` the CLI). A rule is added to the catalogue, the
rules file, and a test together; `lint.test.ts` fails when the catalogue
and `rules.md` differ, and requires a fresh `pm-init` install and the
`pm-export` fixture to lint clean, so a template or file-format change that
breaks a rule fails `just test`. When a skill's file format changes, change
its rule in the same commit.

## The docs site

`pm-docs-site` plans, builds, and checks a local Astro and Starlight site
that renders that export, built on the `@purview-dev/pm-docs-site` package
in `packages/pm-docs-site/`. Its spec is
`skills/pm-docs/references/pm-docs-site/references/spec.md`. A package site is four files
(`package.json`, `astro.config.ts`, `bun.lock`, `.gitignore`), and every
page, view, and module comes from the package; the skill states a
`Minimum package version` and `This skill reads schemaVersion N.`, never
the current package version. `skills/pm-docs/references/pm-docs-site/scripts/consumer.ts`
writes a package site (`write`) and migrates a site the old templates
rendered (`inspect`, `migrate`), deleting only the paths frozen in
`skills/pm-docs/references/pm-docs-site/references/template-files.md`; the skill ships no
site templates and no `site.ts`, only `templates/aspire/` (the AppHost
snippets).

`scripts/validate.ts` fails when the package's
`SUPPORTED_SCHEMA_VERSIONS` (`packages/pm-docs-site/lib/schema-version.ts`)
lacks the export schema's `schemaVersion`, when the SKILL.md sentence names
another version, when the SKILL.md minimum is above the package's version
(SemVer order), when the view list `SKILL.md` states differs from
`VIEW_NAMES` in `packages/pm-docs-site/lib/options.ts`, when the guide or the
package's README names another `schemaVersion` than the package reads, when
`packages/pm-docs-site/test/fixtures/planning.json` does not validate against
the schema, when `docs-site/` holds anything but its four files, and when a
copied Astro Components Kit file in
`packages/pm-docs-site/src/components/lib/` loses its MIT attribution, so a
schema or view change ships with the package change that reads it. The skill
asks the CLI, never the package's source: `pm-docs-site version` prints the
package version and the export `schemaVersion`s it reads, and
`pm-docs-site --help` prints the commands. The skill is the one exception to
the PM-root-only boundary: its build modes write the site, as a step of the
site item's `execute` stage (Non-interruption rule 9 in `rules.md`), and
`maintain` writes it as maintenance — any branch, with or without an active
item (`references/maintain.md`). Neither commits.

`docs-site/` is this repository's package site: its dependency is
`"@purview-dev/pm-docs-site": "file:../packages/pm-docs-site"`, and its
options are in `astro.config.ts`. `just docs-check` builds the package first
(`docs-build`), then installs the site with `--force`, and runs
`bun run check` and `bun run build` there; `--force` matters because Bun
hardlinks a `file:` dependency, so a rebuilt package file would otherwise
never reach the site. A package change is verified by `just package-test`
(the package's tests, its browser tests, and the demo site) and
`just docs-check`.

## Explicit operation authority

Every skill applies the interaction policy before question templates.
Explicit setup, pause, resume, or scoped local operations already approve
that boundary; manual mode retains subsequent unapproved checkpoints.
A same-version managed-section refresh is not a structural migration.
Protect pre-existing staged and working edits, including PM paths, and
commit exact owned paths only. Read-only commands stay read-only.
