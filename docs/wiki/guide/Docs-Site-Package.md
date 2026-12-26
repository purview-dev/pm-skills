# The docs-site package

`@purview-dev/pm-docs-site` renders the project site from `planning.json` as an npm package, so a
site is four files instead of a copy of about 40 templates.

The `pm-docs-site` skill builds a local, searchable Astro and Starlight site from the plan. It used
to copy about 40 template files into each repository, so a template change reached a consumer only
through a rules upgrade. The package moves the pages, the components, and the pinned Astro and
Starlight versions into one versioned dependency, so two sites built from the same `planning.json`
and lockfile render the same pages. The templates and `site.ts` were deleted when the package
shipped ([ADR-005](https://github.com/purview-dev/pm-skills/blob/main/planning/decisions/ADR-005-docs-sites-consume-the-pm-docs-site-package.md)).

## Status

The package is in prerelease on npm. `latest` and `prerelease` both point at the newest prerelease
until a stable release exists, so `bun install` takes it. If `latest` is behind, install the tag
instead: `bun add @purview-dev/pm-docs-site@prerelease`.

## A site in four files

A consumer site holds `package.json`, `astro.config.ts`, `.gitignore`, and the `bun.lock` that
`bun install` writes. It has no `src/` folder: the integration points
Astro at the package's pages.

```json
{
  "name": "my-project-site",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "pm-docs-site dev",
    "build": "pm-docs-site build",
    "check": "pm-docs-site check",
    "preview": "astro preview"
  },
  "dependencies": { "@purview-dev/pm-docs-site": "latest" }
}
```

```ts
// astro.config.ts
import pmDocsSite from '@purview-dev/pm-docs-site';

export default {
  integrations: [
    pmDocsSite({
      title: 'My project',
      planning: '../planning/planning.json',
      docs: {
        root: '..',
        sources: [{ label: 'Project', base: '.', include: ['README.md'], prefix: 'project/' }],
      },
    }),
  ],
};
```

```text
node_modules/
dist/
.astro/
```

`bun.lock` is never hand-written: `bun install` writes it alongside the files above it.

A repository that develops the package itself depends on it with a `file:` path instead of a
version; this repository's `docs-site/` and `examples/demo/` do. Bun hardlinks a `file:` dependency
into `node_modules/`, so a package file that is replaced (an editor's atomic save, a
`git checkout`, a build writing `dist/`) leaves the site on the old content while
`bun install --frozen-lockfile` reports no changes. Run `bun install --force` in the site after
editing the package: that is what `just docs`, `just docs-check`, and `just demo-check` do.

Write `planning.json` with `pm-export` first; the site reads the export only, never the Markdown
planning files.

## The board

The Board is a React island: filter it by owner, milestone, size, and RAG, and group it into lanes
by milestone or by owner. Filter and group state live in the URL
(`/plan/board/?owner=user&milestone=M2&group=milestone`), so a filtered or grouped board can be
linked. The integration adds `@astrojs/react` itself, so a site is still four files.

## Options

| Option | Default | Meaning |
| --- | --- | --- |
| `title` | required | The site title |
| `description` | none | The site description |
| `planning` | `../planning/planning.json` | The export, relative to the site folder |
| `docs` | none | `{ root, sources }`: repository Markdown, each source one sidebar group |
| `views` | all eight | Any of `now`, `milestones`, `graph`, `features`, `inbox`, `briefs`, `strategy`, `decisions` |
| `architecture` | none | `{ project?, highlighting? }`: LikeC4 diagrams, below |

Home, Board, Roadmap, Log, and Risks are always rendered. A docs source has `label`, `base`, and
`include` globs, and optionally `prefix`, `indexFile`, `order`, `collapsed`, and `hidden`.

## Mermaid

` ```mermaid ` fences in repository docs pages and in ADR sections render to inline SVG with
[Pele](https://pele.run) at build time: there is no client-side renderer and no browser in the
build. Pele supports every diagram type built into Mermaid 12.1.0. A fence that does not parse
fails the build and names the file: `pm-docs-site: <file>: mermaid fence is not valid (<message>)`.
A consumer that sets its own `markdown.processor` option to something other than Sätteri keeps it
unchanged; Mermaid fences are then off, with a build warning naming the reason, never a crash.

## Architecture diagrams

The `architecture` option turns on LikeC4 diagrams through `@purview-dev/astroc4`. It is optional: a
site without it never loads astroc4 or LikeC4. A site with it installs them next to the package:

```bash
bun add --exact @purview-dev/astroc4@1.0.0-prerelease.9 likec4 @likec4/core shiki @astrojs/markdown-satteri
```

- **Diagram markers.** A `<!-- purview:likec4 file="…" view="…" -->` comment, then a Mermaid fence,
  then `<!-- /purview:likec4 -->`, renders as the LikeC4 view on the site, while GitHub shows the
  Mermaid. `file` is relative to the page, or `/`-rooted at the docs root. A model that cannot be
  read, or a view it does not declare, keeps the Mermaid and logs a warning; a marker never fails
  the build. Markers work in `.md` pages only, and ADR sections always show the Mermaid.
- **` ```likec4 ` fences** render as diagrams.
- **`project`** names a LikeC4 project folder (a config file and a `views/` folder). The site then
  has one page per views folder at `/architecture/<folder>/` and an `Architecture` sidebar group.

## Commands

The CLI runs under Node 24 or later.

| Command | Does |
| --- | --- |
| `pm-docs-site dev [site-dir]` | Serves the site with Astro's dev server |
| `pm-docs-site build [site-dir]` | Builds the static site and its search index into `dist/` |
| `pm-docs-site check [site-dir]` | Builds nothing: checks the export's `schemaVersion` and that every docs source folder exists, warns when the site does not pin the dependency, then prints the package version, the export path, the schema it reads, and the number of docs sources |
| `pm-docs-site version [site-dir]` | Prints this package's version and the export `schemaVersion`s it reads, then the version a site folder installs (a `file:` path is followed to that folder) |
| `pm-docs-site peers architecture` | Prints the `architecture` option's install command (see [Architecture diagrams](#architecture-diagrams)) |
| `pm-docs-site --help` | Prints the commands, the options, and where the docs live, and exits 0 |

A site folder without `astro.config.*` builds from `--title <title>` and `--planning <path>`.
`--port <n>` and `--host <host>` set `dev` and `build`'s Astro server config, and may appear before
or after the site-dir positional in either order. For `dev` only, they otherwise fall back to the
`PORT` and `HOST` environment variables (an Aspire `AddViteApp` resource sets `PORT`); a flag always
wins, `build` and `check` never read them, and a `dev` environment `PORT` that is not a port number
is ignored with a warning on stderr instead of failing the command.

## Running under Aspire

The `pm-docs-site` skill's `aspire` module wires the site into the repository's Aspire AppHost as a
Vite app resource, in run mode only. The plain variant adds this to the AppHost's `Program.cs` (or
`AppHost.cs`), after the other resources and before `Build()`:

```csharp
// The project site: a local reading aid, so it runs only when the AppHost runs.
if (builder.ExecutionContext.IsRunMode)
{
    builder.AddViteApp("docs", "../../docs-site").WithBun(installArgs: ["--frozen-lockfile"]);
}
```

Replace `"../../docs-site"` with the site folder's path relative to the AppHost project folder.
`AddViteApp` sets the `PORT` environment variable, which the CLI's `--port` fallback reads, so the
site serves on the port Aspire assigns it.

## Supported exports

The package reads `pm-export` `schemaVersion` 6, 7. An export in any other format fails `build` and
`check` with a message that says to run `pm-export`, so a site never renders a plan it cannot read.
`pm-docs-site version` prints the list, so a consumer never has to read the package's source.

## Updating and migrating

The dependency is the `latest` tag, never a version, so a site follows new
releases; `bun.lock` records what a checkout built. Two moves bring a site up to
date, and both end with the four files and a passing check:

- **Updating a package site.** Ask your agent: "upgrade the docs site". The skill's
  `maintain` mode runs `bun update @purview-dev/pm-docs-site` in the site root
  (or `bun install` in a fresh clone), refreshes a missing or stale
  `planning.json`, then `bun run check` and `bun run build` — on any branch,
  beside an active item, without a roadmap item. Nothing pins a version, so
  `bun install --frozen-lockfile` stays repeatable until you update.
  `pm-docs-site check` warns when a site is pinned instead, and the fix is to set
  the dependency back to `latest`. `latest` and `prerelease` both point at the
  newest prerelease until a stable version exists, and
  `bun add @purview-dev/pm-docs-site@prerelease` is the fallback when `latest`
  has not caught up.
- **Migrating a site the templates built.** Its folder holds about 40 files and
  a `pm-docs-site.json` (or a `src/lib/planning.ts` that throws
  `PlanningExportError`). The `pm-docs-site` skill's `upgrade` mode runs
  `scripts/consumer.ts migrate`, which deletes only the paths frozen in its
  `template-files.md`, keeps `package.json`, `bun.lock`, and `.gitignore`,
  writes `astro.config.ts` from the manifest and the `latest` dependency, and
  leaves any file that is not a template file alone unless you say otherwise.
  `inspect` runs first, so the files it would delete and any config the template
  added are printed before anything is removed.

`pm-docs-site version [site-dir]` shows the version a site installs; on a
package older than `0.1.0-pre.10` it prints the usage instead, and the version
is read from `package.json`. After either move, `pm-docs-site check` exits 0 and
`just docs-check` proves the build.

## Versions

The package is versioned on its own, by `version` in `packages/pm-docs-site/package.json`, and is
not tied to the rules version. A prerelease is published under the `prerelease` dist-tag and a
stable version under `latest`; `latest` follows the newest prerelease until a stable release
exists. The `pm-docs-site` skill states a **minimum** version, never the current one, and
`pm-docs-site check` compares the version a site installs with it. How a version is checked,
published, and tagged is in
[Development](../contributing/Development.md#the-docs-site-package).
