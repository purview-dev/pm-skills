---
name: pm-docs-site
description: Use when the user asks for a project documentation site, a docs site, or a local, searchable web page of the plan, board, roadmap, milestones, features, or log; asks to add a module (repository docs, LikeC4 architecture, Aspire resource), a view, or a page to that site; asks whether the site is current; asks to upgrade, fix or repair the docs site or its @purview-dev/pm-docs-site package and lockfile; or pm-export's schemaVersion has moved past the site's. Plans a new site as a roadmap item, maintains an existing site in place (maintain: dependency, lockfile, compatibility, rebuild, any branch, beside an active item), builds it inside a docs-site item's workflow, or checks an existing site (read-only).
---

# pm-docs-site

Build and maintain a local Astro and Starlight site that renders
`<PM root>/planning.json`, on the `@purview-dev/pm-docs-site` package: Home,
Board, Roadmap, Log, and Risks; by default the Now, Milestones, Graph,
Features, Inbox, Briefs, Strategy, and Decisions views; site search over all
of them; and the optional modules. The site is four files (`package.json`,
`astro.config.ts`, `bun.lock`, `.gitignore`), and every page comes from the
package. The site only reads the export. Changing the plan still goes
through the other `pm-*` skills, and a stale page is fixed with `pm-export`.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions, Roadmap order and edits,
Challenge protocol, Persistence, Asking the user, and Communication
contract; follow the Non-interruption rules in the pm-skills section of the
agent instructions file (`AGENTS.md` or `CLAUDE.md`), and
`<pm-setup skill>/references/commit.md` (Committing PM state). PM root is its
`PM state directory` setting (default `planning/`).

- Spec: `references/spec.md` in this skill's folder.
- Steps: `references/plan.md` (`plan`, `check`) and `references/build.md`
  (`scaffold`, `extend`, `upgrade`); the Aspire step is `references/aspire.md`.
- Outputs: `references/outputs.md`.
- Aspire AppHost snippets: `templates/aspire/MODULE.md`.

## Package

Minimum package version: `0.1.0-pre.13`

This skill reads schemaVersion 7. The package also reads legacy schema 6.

The package's README (`node_modules/@purview-dev/pm-docs-site/README.md` in
the site root) documents every option and the CLI. A site depends on the
`latest` tag, never a version, so an install takes the newest release and the
skill never pins one:

```bash
bun install
```

`bun.lock` records what a checkout built; `bun update
@purview-dev/pm-docs-site` moves the site to the newest release.

Ask the CLI, never the package's source: `bunx pm-docs-site version [site
root]` prints `pm-docs-site <version>` (the package that answers),
`schemaVersions <list>` (the exports it reads), and, for a site folder, the
version that folder installs, following a `file:` path to its folder. A
package older than the minimum has no `version` command (it prints the usage
and exits 2): read the site's `package.json` instead. `bunx pm-docs-site
--help` prints every command. A site whose installed version is below the
minimum, whose dependency is missing or pinned to a version, or whose package
does not read the export's `schemaVersion` is upgraded (`upgrade`); when
`latest` is behind (the publish workflow warns when it cannot move the tag),
`bun add @purview-dev/pm-docs-site@prerelease` installs the newest
prerelease, and the dependency goes back to `latest` afterwards. An upgrade
or a migration ends with the site root holding exactly the four files.

`scripts/consumer.ts` in this skill's folder writes a package site, and
migrates a site the old templates rendered (it has `pm-docs-site.json`):

| Command | Effect |
| --- | --- |
| `bun <skill>/scripts/consumer.ts write <site root> --options '<json>'` | Writes `astro.config.ts` from the `pmDocsSite()` options, `package.json` (the CLI's scripts, no dependencies), and `.gitignore` when missing |
| `bun <skill>/scripts/consumer.ts inspect <site root>` | Read-only. Prints JSON: `listed` (template files present), `unlisted` (files that are not template files), `options` (mapped from the manifest), `extraConfig` (the site's `astro.config.mjs` when it holds more than the template's), `architectureDir` |
| `bun <skill>/scripts/consumer.ts migrate <site root> [--include-unlisted]` | Deletes the `listed` files and the manifest (last), writes `astro.config.ts` and `package.json`. With an unlisted file and no `--include-unlisted`, deletes nothing, lists the files, and exits 1 |

The template files are frozen in `references/template-files.md`; `migrate`
deletes only those paths.

## Modes

| Mode | Kind | When | Effect |
| --- | --- | --- | --- |
| `plan [<module or view>]` | PM | Default when no docs site exists and the user asks for one: "add a docs site", "put the plan on a web page", "add the architecture views to the site", "add the features page" | Add one roadmap item; one PM commit |
| `check` | Read-only | "is the docs site current?", after `pm-export` reports a new schema, or during a workflow | Compare the site's package with the minimum and the export; write nothing |
| `maintain` | Maintenance | The site, its package, its lockfile or its compatibility needs fixing, and the user asks to fix, upgrade or repair it — with or without an active item, milestone, plan or feature branch | Update the dependency and lockfile, apply compatibility changes, rebuild, validate; reconcile an existing docs-site item; no new roadmap item |
| `scaffold` | Build | The active docs-site item's plan step says to build the site | Write the four files, the `Docs` group, and the modules named in the item |
| `extend <module or view>` | Build | The active item adds `repo-docs`, `architecture`, or `aspire`, or switches a view on or off | Change one option in `astro.config.ts`, or run the Aspire step |
| `upgrade` | Build | A template site is being migrated onto the package inside a docs-site item | Move the site to the newest package, or migrate a template site onto it |

Modules: `repo-docs` (the `docs` option), `architecture` (the
`architecture` option), `aspire` (the Aspire step; spec section 6). Views:
`now`, `milestones`, `graph`, `features`, `inbox`, `briefs`, `strategy`,
`decisions`. Every view is on unless the `views` option leaves it out.
Search is part of the package.

## Guard

- If `<PM root>/config.md` is missing: `No managed PM state at <PM root>. Delivery planning is not initialized.`
  Stop.
- **Never write the PM root from a build mode**: not `planning.json`, its
  schema, or any other PM file (spec rule 2). A missing or stale export is
  fixed with `pm-export`.
- `plan` is a PM state run: Non-interruption rule 6 applies, and during an
  active workflow apply rule 4 and stop.
- `check` is read-only and may run during a workflow (Non-interruption
  rule 3). Resume the step in progress afterwards.
- **`maintain` is independent maintenance**
  (`<pm-setup skill>/references/proportionality.md`): it runs
  when the user asks to fix, upgrade or repair the site, on any branch, with an
  active item, a dirty tree or no roadmap item at all. It never asks the user to
  finish an item first and never plans one. It writes the site root, the
  lockfile and, when the export is stale, the export through `pm-export`; it
  preserves every other file the user changed and leaves `NOW.md`, the active
  item and its checkpoint exactly as they were. When a roadmap item already
  covers this maintenance (its `Note` names `pm-docs-site` and an upgrade, e.g.
  `R-044`), reconcile it through `pm-item` when its `Done when` is met — never
  create a second item and never close the active item.
- **Build modes** (`scaffold`, `extend`, `upgrade`) follow Non-interruption
  rule 9. Before writing anything, confirm every condition and stop at
  the first that fails, with its reply:

  | Condition | Reply |
  | --- | --- |
  | `NOW.md` is active and its `Session` equals the current branch | `No docs-site item is active here. A docs-site delivery item must be planned first.` |
  | The active item's `Note` names `pm-docs-site` | `<ID> <title> is not a docs-site item. A docs-site delivery item must be planned first.` |
  | `NOW.md`'s stage is `execute` | `pm-docs-site builds in execute; <ID> <title> is at <stage>.` |
  | The current branch is the PM branch | `Build modes never write on the PM branch (<branch>).` |
  | `bun --version` succeeds | `Bun is required: https://bun.sh. Restore the prerequisite within authority, then retry.` |
  | `node --version` prints v24 or later | `Node 24 or later is required (found <version or none>): https://nodejs.org. Restore the prerequisite within authority, then retry.` |

- Build modes write only the site root (its four files, and `bun add` of
  the package and the architecture peers there), the `Docs` group in the
  `justfile`, and the AppHost files the Aspire step edits on the user's
  yes. They never stage, commit, push, or create branches: the workflow
  commits.
- A package site has no pages, components, or `src/` folder: never add
  one. Edit only the `pmDocsSite()` options in `astro.config.ts` and the
  scripts in `package.json`; `upgrade` also adds, from `extraConfig`, the
  other integrations beside `pmDocsSite(...)` and the top-level options
  (`site`, `base`) in `defineConfig`, and nothing else. Never fill a page from anything but the export
  (spec rules 1 and 3), and never copy a `docs/` or PM file into the site
  (spec rule 6).
- Never invent an option value. Derive it from the repository as the steps
  say, or ask.
- Never read the package's source for its version or for the export
  schemas it reads: `pm-docs-site version` answers both. Read
  `<site root>/package.json` only when the site has no `node_modules/`.
- On Windows the site root and its `node_modules/` must be on one drive:
  Astro cannot build across drives, and a cross-drive build failure is
  handled in `references/build.md` step 8.

## Steps

| Mode | Steps |
| --- | --- |
| `plan` | `references/plan.md`: Steps (plan) |
| `check` | `references/plan.md`: Steps (check) |
| `maintain` | `references/maintain.md` |
| `scaffold` | `references/build.md`: Steps (scaffold), then the Aspire step |
| `extend` | `references/build.md`: Steps (extend) |
| `upgrade` | `references/build.md`: Steps (upgrade) |
| the Aspire step | `references/aspire.md` |

## Outputs

`references/outputs.md` holds the fixed reply for `plan`, `check`, and the
build modes (`scaffold`, `extend`, `upgrade`).
