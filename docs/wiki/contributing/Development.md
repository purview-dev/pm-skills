# Development

The tools, `just` recipes, checks, and git hooks for working on this repository, and how to add a
skill. Versioning rules are in [Versions and releases](Versions-and-Releases.md).

Requires [`bun`](https://bun.sh) and, for the git hooks,
[`lefthook`](https://lefthook.dev/installation) and
[`just`](https://github.com/casey/just).
Run `bun install --frozen-lockfile` once after cloning; `just install` also
does this before installing the hooks.

This repository manages itself with these skills: `planning/` is its live
PM state, and `docs-site/` is the site `pm-docs-site` builds from it.

## Build, test, and lint

The skills have no build system; the docs-site package
(`packages/pm-docs-site/`) and the site built on it (`docs-site/`) are the
built and tested parts. Validation, Markdown linting, and the docs-site
check run locally and in CI (`.github/workflows/ci.yml`, which runs the
same `bun` commands as the `just` recipes). Markdown is linted with
`markdownlint-cli2`, using `.markdownlint-cli2.jsonc` (default rules, with
`MD013` disabled, `node_modules/` ignored at any depth):

- Install the pinned hook dependency and git hooks (requires `bun` and
  `lefthook`; verifies the tools first): `just install`
- Link this repository's skills into `.claude/skills/` and
  `.agents/skills/` (replaces only this repository's skill names; the links are
  gitignored), so the agents working here use the skills as they are being
  edited: `just setup-skills`. `just setup-skills --cli` uses
  `bunx skills add ./ -y` instead, which copies the skills, so edits to
  `skills/` go stale until it runs again.
- Serve the project site (its plan from `planning/planning.json`, the
  README, these docs, and every skill): `just docs`
  (<http://localhost:4321>). Search works only on a build:
  `just docs-preview`. Build the package, then type-check and build the
  site: `just docs-check`. Each recipe builds the package first
  (`docs-build`) and installs the site with
  `bun install --frozen-lockfile --force`: the site depends on the package
  by `file:`, which Bun hardlinks, so a package file replaced by an atomic
  save, a `git checkout`, or a build would otherwise leave the site on
  stale code. `just demo-check` installs the demo the same way.
- Ask an installed package what it is: `bunx pm-docs-site version
  [<site root>]` prints its version, the export `schemaVersion`s it reads,
  and the version a site installs (a `file:` path is followed to its
  folder); `bunx pm-docs-site --help` lists the commands.
- Install, test, and type-check the `@purview-dev/pm-docs-site` package in
  `packages/pm-docs-site/`, then run its browser tests in Chromium (Node 24
  or later) and check the demo site: `just package-test`.
- Open the demo site (`examples/demo/`, an invented plan that fills every
  view, built on the local `packages/pm-docs-site`): `just demo`. Check it:
  `just demo-check` (part of `just package-test`). Its
  `planning/planning.json` is derived: `just bump` refreshes it on a
  major, and
  `bun skills/pm-docs/references/pm-export/scripts/export.ts write --frozen --root examples/demo --pm-root planning/`
  after a demo PM edit.
- Test the skills' scripts (`pm-export`'s exporter, `pm-lint`,
  `pm-docs-site`'s consumer script) and the behavioural-evaluation harness:
  `just test` (fast, seconds; part of `just verify`).
- Test physical installation integrity and recovery: `just test-install`
  (slow on Windows; included in CI and `just lint-check`).
- Exercise real Skills CLI fresh installation, current repair logic against
  the previous published tag, and a previous-release-to-checkout upgrade:
  `just install-check` (network required). The current release's tag cannot be
  verified before it exists.
- Test migration assessment against real Git repositories: `just test-assess`
  (slow on Windows; included in CI and `just lint-check`).
- Test revision-bound receipts against real Git repositories: `just test-receipt`
  (slow on Windows; included in CI and `just lint-check`).
- Run the behavioural evaluations against a real agent host: `bun
  evaluations/run.ts evaluations/adapters/opencode.ts [case-id]` (or
  `evaluations/adapters/codex.ts`). Each adapter installs the shipped skills
  into a disposable fixture, feeds the case's answers only as the agent asks for
  them, and prints the user-facing reply; the runner checks the fixture's files
  and git state, not the wording. `PM_EVAL_TRANSCRIPT_DIR` records what the host
  printed turn by turn, `PM_EVAL_KEEP` keeps a fixture, and
  `PM_EVAL_TIMEOUT_MS` raises the per-phase timeout (default 300 s; a package
  install plus a build needs more). Transcripts are gitignored. The cases and
  prior host results are in [`evaluations/README.md`](../../../evaluations/README.md).
  Evaluations are optional; `just release-gate` checks a recorded full-suite
  result without making it a release requirement.
- Test `pm-next`'s PM branch sync against real git remotes:
  `just test-pm-sync` (slow, minutes; CI runs it, every push does not).
- Test `pm-ship land` against real git (push, pull request title and
  body, cleanup, a linked worktree, the guards): `just test-pm-ship-land`
  (slow; CI runs it, every push does not).
- Lint `planning/` against the PM file format: `just pm-lint` (fix the
  layout findings: `just pm-lint fix`; part of `just verify`).
- Fast checks for a push: `just verify` (runs `just validate`, `just test`,
  `just pm-lint`, and Markdown lint). It is the pre-push path and stays
  under 30 seconds; the performance budgets live in the managed section's
  `## Performance` rules, and `scripts/performance.test.ts` enforces the
  context and skill-read ones.
- Report the estimated tokens each session type loads, against those
  budgets: `just perf`. The budgets are measured twice, because this
  repository is not representative: here, with its grown PM state, and in
  an installed consumer (`npx skills add`, then `pm-init`).
  `scripts/performance.test.ts` builds that installed fixture and fails
  when either case passes its budget.
- The report also names the design, plan, execute, or finish skill each
  stage loads and warns when one exceeds 5,000 estimated tokens. Native handoffs are included; custom handoffs may be configured and are measured in the same way.
- Lint all Markdown, validate skills, and test their scripts:
  `just lint-check` (runs `just verify`, `just test-install`, `just test-assess`, `just test-receipt`, `just install-check`, `just test-pm-sync`,
  `just test-pm-ship-land`, and `just package-test`; auto-fix Markdown: `just lint-fix`). It is the full
  local run, matching CI, so run it on demand rather than on every push.
- Validate only (`scripts/validate.ts`: frontmatter, README, managed-section
  and setup inventory, `pm-setup`'s skill counts against the shipped
  skills, markers, `pm-init` template placeholders, the export
  schema against its example, the `pm-docs-site` package's supported
  schema versions and fixture against the schema, the skill's minimum
  package version against the package's, the Astro Components Kit MIT
  attribution, the section installed in `AGENTS.md`, the size and index of
  the part above it, `docs-site/` holding only its four files, and the
  package's licence copy and the `latest` dependency its docs show): `just validate`
- Lint one file: `bunx markdownlint-cli2 skills/pm-session/references/pm-next/operation.md`

## Git hooks

Hooks are configured in `.config/lefthook.yml`: `pre-commit` runs
`pm-lint check --staged` on the staged `planning/` files, `commit-msg` runs
the locally installed `commitlint` (rules in `commitlint.config.mts`), and
`pre-push` runs `just verify` and `just version-check`. `just verify` is
deliberately fast: the slow suites (`just test-pm-sync`, `just
test-pm-ship-land`, `just package-test`) run in CI and on demand through `just lint-check`, so a
push is not a full CI run.

## Adding a skill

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

Full conventions are in [Conventions](Conventions.md); how the parts fit is
in [Architecture](Architecture.md); where each file lives is in
[Repository layout](Repository-Layout.md).
