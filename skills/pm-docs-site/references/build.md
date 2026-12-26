# Steps: scaffold, extend, upgrade

The three build modes. `SKILL.md` holds the package rules, the modes table, and
the guard they all confirm first; this file holds their steps, in order. They
write only the site root, the `Docs` group in the `justfile`, and the AppHost
files the user says yes to, and they never stage or commit.

## Steps (scaffold)

1. Confirm the build-mode guard. Read the site root, modules, and views
   from the active item's `Note`.
2. If the site root exists and is not empty, reply `<site root> exists.
   A docs-site check is needed.` Stop.
3. **Options.** Build the `pmDocsSite()` options:
   - `title`: `<Project name> project`, the name from the README's first
     heading, else the repository folder.
   - `description`: `The plan for <Project name>, from <PM
     root>planning.json.`; add `, its docs and architecture views` for each
     module that adds them.
   - `planning`: `<site to root>/<PM root>planning.json`, written only when
     it is not `../planning/planning.json`.
   - `docs`, with `repo-docs`: as in `extend` (repo-docs).
   - `views`: only when the `Note` names fewer than every view (`views:
     none` is `[]`).

   Put `title` and `description` in the output `Note` so the user can
   correct them.
4. **Write** with `bun <skill>/scripts/consumer.ts write <site root>
   --options '<the options as JSON>'`.
5. **Install** in the site root: `bun install`. The `package.json`
   `consumer.ts` wrote depends on the `latest` tag, so this resolves the
   newest release and writes `bun.lock`, which records what this checkout
   built. Read the installed version with `bunx pm-docs-site version <site
   root>` when it prints (`0.1.0-pre.10` and later; its `site <site root>:`
   line follows a `file:` path), else from the dependency in `package.json`.
   When it is below `Minimum package version`, `latest` has not caught up:
   run `bun add @purview-dev/pm-docs-site@prerelease`, set the dependency
   back to `latest`, and re-read it; still below, stop with
   `@purview-dev/pm-docs-site <version> is below the minimum <minimum>.` An
   install that fails (offline, or a registry that does not serve the scope)
   changes nothing: report its first line and stop.
6. **Modules.** With `architecture` in the `Note`, run the `extend`
   architecture steps.
7. **Commands.** When a `justfile` exists, add the `Docs` group from spec
   section 5, with `<site root>` replaced. Never add or change its shell
   settings. Otherwise put the commands in the output `Note`.
8. **Verify** in the site root: `bun run check`, then `bun run build`. The
   build writes the search index: confirm `dist/pagefind/pagefind-entry.json`
   exists and report its `page_count` as `Search: <n> pages indexed`. When
   `planning.json` is missing from this checkout, both fail with `No plan
   export at <path>.` by design: report it as `Build: needs <PM
   root>planning.json in this checkout` and leave the acceptance check
   open. When `bun <pm-export skill>/scripts/export.ts check` reports the
   export stale, report it in the `Note`: the pages show the plan as last
   exported, and `pm-export` refreshes it (spec rule 2). On Windows, a build
   that fails with a cross-drive error means the site root and its
   `node_modules/` are on different drives: reply `Astro cannot build
   across drives. Move <site root> beside the package, or link the package
   onto the same drive, then validate the docs site.`
9. **Aspire.** Run the Aspire step (`references/aspire.md`).
10. Show the output (`references/outputs.md`). The workflow commits the files.

## Steps (extend)

1. Confirm the build-mode guard and that the site is a package site
   (`astro.config.ts` imports `@purview-dev/pm-docs-site`). A template site:
   reply `<site root> is a template site. A docs-site package upgrade is needed.` No
   site: reply `No docs site. A docs-site delivery item must be planned first.` Stop.
2. Apply the one change:
   - **A view:** set the `views` option to the views the item names, and
     remove it when that is every view.
   - **`repo-docs`:** set `docs: { root: '<site to root>', sources: [...] }`.
     Each source has `label` (its sidebar group), `base` (a folder from the
     repository root), `include` globs, and optionally `prefix`,
     `indexFile`, `order: 'desc'` (date-named files), `collapsed`, and
     `hidden`. With `docs/`: `Overview` (`docs`, `*.md`), `Design records`
     and `Plans` (the specs and plans folders from the Handoffs table,
     `order: 'desc'`, `Plans` collapsed), then `More` (`docs`, `**/*.md`,
     `hidden: true`). Without `docs/`, list the Markdown the repository
     has (`{ label: 'Project', base: '.', include: ['README.md'], prefix:
     'project/' }`). Never move or copy a file to fit a source. A source
     that would give a page the ID `index` needs a `prefix`.
   - **`architecture`:** find the LikeC4 model folder (the one that holds
     `views/`). When it has no LikeC4 config file (`likec4.config.json`,
     `.likec4rc`, `likec4.config.ts`, or another name LikeC4 reads), reply
     `<folder>: no LikeC4 config file.` and stop; never create one. Set
     `architecture: { project: '<site to root>/<folder>' }`. In the site
     root, run `bunx pm-docs-site peers architecture` and run the command
     it prints there.
   - **`aspire`:** run the Aspire step (`references/aspire.md`), then show
     the output. Stop.
3. **Verify** as in `scaffold` step 8. With `architecture`, the build also
   writes one `architecture/<folder>/index.html` per folder under
   `views/`.
4. Show the output (`references/outputs.md`).

## Steps (upgrade)

1. Confirm the build-mode guard.
2. **A package site** (no `pm-docs-site.json`): in the site root, record the
   version the site installs (`bunx pm-docs-site version <site root>`'s
   `site <site root>:` line, or the dependency in `package.json` when the
   installed package predates the command). Set the dependency to `latest`
   when it names a version or a range -- the policy is to follow releases,
   never to pin one -- then run `bun update @purview-dev/pm-docs-site` (with
   a `file:` dependency, keep its path and run `bun install`). Compare the
   installed version after the update with `Minimum package version` and with
   the version recorded before it, in SemVer order. Below either, restore
   both files with `git checkout -- package.json bun.lock` (they are
   committed) and stop with `package below minimum (<installed> < <minimum>)`
   or `latest is older than the installed version (<installed> <
   <previous>)`. When `latest` is behind, run `bun add
   @purview-dev/pm-docs-site@prerelease`, set the dependency back to `latest`,
   then compare again. With the `architecture` option set, run the command
   `bunx pm-docs-site peers architecture` prints. Go to step 9.
3. **A template site** without a manifest (a `src/lib/planning.ts` with
   `PlanningExportError`): write `pm-docs-site.json` first, with its
   `modules` and `values` (`SITE_TITLE`, `SITE_DESCRIPTION`,
   `SITE_TO_ROOT`, `PM_ROOT`, and `LIKEC4_DIR` with `architecture`)
   recovered from its files; ask for any that cannot be recovered.
4. **Inspect** with `bun <skill>/scripts/consumer.ts inspect <site root>`.
   When `unlisted` is not empty, list those paths, then ask one choice
   question: `<n> files in <site root> are not template files. How should
   upgrade continue?` with `Stop so I can move them (recommended)` and
   `Delete them too`, and the `Explain <ID>` escape option for the active
   item. On `Stop so I can move them`, reply `Upgrade stopped: <n> files
   are not template files; nothing was deleted.` and stop.
5. **Show** `extraConfig` when it is not `null`: the site's
   `astro.config.mjs` holds integrations or options the template did not.
   Print it before anything is deleted.
6. **Migrate** with `bun <skill>/scripts/consumer.ts migrate <site root>`,
   adding `--include-unlisted` on `Delete them too`. Then carry
   `extraConfig` into `astro.config.ts` by hand: other integrations go in
   `integrations` beside `pmDocsSite(...)`, and top-level options (`site`,
   `base`) in `defineConfig`. A Starlight option the template did not set
   cannot be carried, because the package configures Starlight: name it in
   the `Note`. Then confirm the site root holds exactly `package.json`,
   `astro.config.ts`, `bun.lock`, and `.gitignore` (besides `node_modules/`,
   `dist/`, and `.astro/`). A path still listed is a bug in
   `references/template-files.md`: stop and report it rather than deleting it
   by hand.
7. **Install** in the site root: record the installed
   `@purview-dev/pm-docs-site` version from `package.json`, when the
   template left one (otherwise there is none to compare), then run
   `bun install`: the rewritten `package.json` depends on `latest`, so this
   resolves the newest release. Compare the installed version after the
   install with `Minimum package version` and, when one was recorded, with
   the version recorded before it, in SemVer order. Below either, restore
   both with `git checkout -- package.json bun.lock` and stop with
   `package below minimum (<installed> < <minimum>)` or
   `latest is older than the installed version (<installed> < <previous>)`;
   when `latest` is behind, run `bun add
   @purview-dev/pm-docs-site@prerelease` and set the dependency back to
   `latest` first. When `architectureDir` is set, run the command `bunx
   pm-docs-site peers architecture` prints.
8. **Views and Aspire.** When the manifest listed `views`, the mapped list
   is kept; when it lacks `graph` or `decisions`, add the `Note` line
   `Views graph and decisions are off: the site's views list predates
   them. Add them to views in astro.config.ts to turn them on.` An AppHost
   that already runs the site keeps its snippet (the site folder and the
   `dev` script are unchanged). A site without one runs the Aspire step
   after step 9.
9. **Verify** as in `scaffold` step 8, then show the output
   (`references/outputs.md`). Pass on `migrate`'s `Note` lines: a hand edit
   to a removed template file is lost, and `git show HEAD:<path>` recovers
   it.
