# Steps: plan and check

The two modes that touch PM state once (`plan`) and write nothing (`check`).
`SKILL.md` holds the package rules, the modes table, and the guard; this file
holds their steps, in order.

## Steps (plan)

1. **Find the site.** Search the repository, excluding `node_modules/`,
   for an `astro.config.ts` that imports `@purview-dev/pm-docs-site` (a
   package site), a `pm-docs-site.json` (a template site), or a
   `src/lib/planning.ts` that contains `PlanningExportError` (a template
   site built before the manifest). When one exists and the request is for
   the core site, reply `A docs site exists at <site root>.` and run
   `check` instead.
2. **Profile the repository.** Record, citing paths: the PM root; whether
   `<PM root>/planning.json` exists; the specs and plans folders from the
   Handoffs table; `docs/` and its `*.md` count; a LikeC4 model (a folder
   with a LikeC4 config file and a `views/` folder of `*.c4` files); an
   Aspire AppHost (a project with `Sdk="Aspire.AppHost.Sdk"`, or an
   `apphost.mts` or `apphost.ts` that imports Aspire) and whether a C#
   AppHost uses `Purview.Aspire.ResourceKit`; AppHost composition tests; a
   `justfile`; whether `bun --version` succeeds; and whether `node --version`
   prints v24 or later.
3. **Choose** from the repository, request and existing decisions.
   Use the recommended reversible defaults when delegated; ask only
   about material unresolved choices:
   - The site root: `docs-site` (recommended) when `src/` does not exist,
     else `src/docs-site` (recommended); the other is the second option.
   - For the core site, the modules to include: multi-select of the modules
     whose content exists from step 2. Omit the question when none exists.
   - For the core site, the views: `Every view (recommended)` (Now,
     Milestones, Graph, Features, Inbox, Briefs, Strategy, Decisions) or
     `Core pages only` (Home, Board, Roadmap, Log, Risks); the free-text
     entry names a subset.
   - The position: bottom of Later unless the request specifies another
     position; apply the shared roadmap order rules.
4. **Challenge** the item (Challenge protocol). The core site is size `M`
   and needs every check; a module or a view is `S` and needs checks 1, 2,
   and 5. Use the profile as evidence: no `planning.json` yet means the
   item depends on running `pm-export` first. A page that no package view
   renders is not a site item: reply `No @purview-dev/pm-docs-site view
   renders <page>. A new page is a package change; park it with pm-park.`
   and stop.
5. **Add the item** (Roadmap order and edits: add), with:
   - Title: `Project docs site`, `Docs site: <module> module`, `Docs site:
     <view> view`, or `Docs site: upgrade to the pm-docs-site package`.
   - `Serves` and `Milestone`: reuse existing associations, or infer the
     applicable ones from agreed outcomes; ask only if materially ambiguous.
   - `Owner: agent`. `Size` from step 4.
   - `Done when`: the spec section 7 acceptance checks that apply, joined
     with `;`.
   - `Note: Build with pm-docs-site <scaffold | extend <module or view> |
     upgrade> at <site root> (modules: <list | none>; views: <all | list |
     none>). Spec: pm-docs-site references/spec.md.`
6. **Commit** the PM state (`<pm-setup skill>/references/commit.md`: Committing PM state) with
   `docs(pm): add <ID> docs site`.
7. Show the output (`references/outputs.md`).

## Steps (check)

1. **Find the site** as in plan step 1. If none exists, reply `No docs
   site. A docs-site delivery item must be planned first.` Stop. A template site (a
   `pm-docs-site.json`, or a `src/lib/planning.ts` without one) reports
   `template site (run upgrade)`; go to step 5.
2. **Package version.** With `<site root>/node_modules/` present and `bun
   --version` succeeding, run `bunx pm-docs-site version <site root>` in the
   site root. It prints `pm-docs-site <version>` for the installed package,
   `schemaVersions <list>`, and `site <site root>: @purview-dev/pm-docs-site
   <version>` for the version the folder installs (a `file:` path is
   followed to that folder). A package without the `version` command answers
   with `usage:` and exit 2: read `<site root>/package.json` instead. From
   either, in SemVer order: compare a version with `Minimum package version`,
   read the `version` in a `file:` folder's `package.json`, and treat any
   dependency that is not `latest` (`0.1.0`, `^0.1.0`, `~0.1`) as pinned. A
   site with no such dependency: reply `@purview-dev/pm-docs-site is not
   installed in <site root>. Run bun install there.` Stop.
3. **Schema.** Read the `schemaVersion` of `<PM root>/planning.json` (if it
   exists) and the `schemaVersions <list>` line from step 2; without the
   command, read `SUPPORTED_SCHEMA_VERSIONS` in the installed package's
   `lib/schema-version.ts`. When `<site root>/node_modules/` exists and `bun
   --version` succeeds, run `bun run check` in the site root: `pm-docs-site
   check` reads the export and the docs sources, builds nothing, and prints
   the package version, the export path, the schema it reads, and the docs
   source count. Never run `bun install` or the build here.
4. **Report** the first finding in one line, in this order of precedence:
   - `template site (run upgrade)`
   - `not installed (run bun install)` (step 2)
   - `package below minimum (<installed> < <minimum>)`
   - `dependency pinned (<spec>)` (step 2): set the dependency to `latest` in
     `package.json`, so installs follow new releases (spec rule 8)
   - `schema unsupported` (`The package reads schemaVersion <list>; the
     export is <k>.` An export older than the list: run `pm-export`.)
   - The first line `pm-docs-site check` printed, when it exited 1.
   - `current`.
5. Recommend `just docs-check` (or the `bun` commands in spec section 5)
   for the build check.
6. If the site needs an upgrade, it is maintenance: say which finding needs
   fixing and, when the user asked to fix, upgrade or repair the site, run them
   (`maintain`). When the user only asked whether it is current, report the
   finding and add one line: `Fixing this is maintenance: say "upgrade the docs
   site" and it runs without a roadmap item.` Never ask to plan a docs-site item
   for an upgrade, and never stop at the report when the user already asked for
   the fix.
7. **Recovery.** An install below the minimum because `latest` has not caught
   up is a blocker: report `package below minimum (<installed> < <minimum>)`
   and stop; never install a prerelease or edit `package.json` by hand to
   satisfy the comparison. A `bun install` or `bun add` that fails (offline,
   or a registry that does not serve the scope) changes nothing: report its
   first line and stop.
