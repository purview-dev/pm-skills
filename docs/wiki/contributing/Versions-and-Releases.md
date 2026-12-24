# Versions and releases

How the rules version, `package.json`, and the `@purview-dev/pm-docs-site` package version move,
and what the release workflows do with them. Read it before a version bump or a release.

## Bumping the version

- Bump the version: `just bump <part>` (`scripts/bump-version.ts`, on the
  SemVer helpers in `scripts/semver.ts`): `patch`, `minor`, `major`,
  `prepatch`, `preminor`, `premajor`, `prerelease` (each pre part takes
  `--preid <id>`, default `pre`), `release`, or `set <version>`. Raising
  the major (`major`, `premajor`) is a rules bump.
- Check the version against main: `just version-check`
  (`scripts/check-version.ts`; also run on push and in CI on every push and
  pull request to `main`).
- `just bump major` or `just bump premajor` raises the marker, the config
  template, and `package.json` to `<N+1>.0.0` or `<N+1>.0.0-pre.1`; then
  run `pm-setup` to install the rules here. Every other part keeps the
  major and writes `package.json` only. The repository-only `release`
  skill (`skills/release/SKILL.md`) picks the part, bumps, and commits; it
  is not installed into consuming projects.

## The rules version

Releases are driven by the `version` field in `package.json`, a SemVer 2.0
version, and its major is the rules/skills version: rules `version=18` ships
as `18.x.y`, and a prerelease of rules 19 as `19.0.0-pre.N`.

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
  `planning/config.md`, and the section installed in `AGENTS.md` all match
  the `version=N` marker. `pm-setup` writes the last two.
- `scripts/check-version.ts` compares the branch with the version on `main`
  (CI: the pull request base; pre-push: the merge base with `origin/main`).
  The version never goes back, and a bumped version has no `v{version}`
  tag. A pull request that changes `skills/**` must raise the marker past
  the one on `main`, so released rules are never changed in place. The one
  exception is an unreleased prerelease line: while `main` is
  `N.0.0-<pre>` and `vN.0.0` is not tagged, a skills change may stay on
  rules N if `package.json` moves forward (`just bump prerelease`, or
  `just bump release` to ship it). A pull request that touches nothing
  under `skills/` (docs, CI, scripts, package metadata, `AGENTS.md`) keeps
  the rules version; it may keep `package.json` or move it forward within
  that major.
- Every skills change is a rules bump, so a consumer's `pm-resume` asks it
  to run `pm-setup` and the change reaches it. Add a `Version N` line to the
  upgrade notes in `skills/pm-setup/references/upgrade.md` when the rules
  themselves change.

## Releasing the skills

- `.github/workflows/release.yml` creates the `v{version}` tag and a GitHub
  release when `package.json` changes on `main`, and skips when the tag
  already exists. Stable releases require current two-host behavioural
  evidence; see [Behavioural evaluations](../../../evaluations/README.md).
  A prerelease version (`19.0.0-pre.1`) becomes a GitHub
  prerelease, never the latest release. Consumers who install from `main`
  get whatever `main` holds, prerelease or not.

## The docs-site package

`packages/pm-docs-site/` is the `@purview-dev/pm-docs-site` npm package
([The docs-site package](../guide/Docs-Site-Package.md)). It has its own
version, in its own `package.json`, outside the rules version, and its own
tag, `pm-docs-site-v<version>`; a change to it needs no rules bump. Its
release follows purview-dev/astroc4: bump the package's `version` and merge
to `main`.

- **Version changes.** `scripts/check-version.ts` (`just version-check`, CI,
  and the pre-push hook) fails a package version that is not SemVer, is
  older than the one on `main`, is bumped to a version that is already
  tagged, or is a prerelease of a released version. Prereleases use the
  `pre` id (for example `0.1.0-pre.1`).
- **Publishing.** `.github/workflows/publish-pm-docs-site.yml` runs when
  `packages/pm-docs-site/package.json` changes on `main`. It fails a version
  that is not SemVer, and a stable version off `main`; it skips, green, when
  the tag exists or the package is `private`. It then tests, type-checks,
  checks the exports, and publishes to npm through trusted publishing, with
  no token. A version already on npm is not published again, and `latest`
  stays on the newest prerelease until a stable version exists.
- **Tagging.** The workflow creates the `pm-docs-site-v{version}` tag and a
  GitHub release after the publish, never marked as the repository's latest
  release. Never push a `pm-docs-site-v*` tag by hand: it makes that
  version's release skip.
- **Locked by tests.** `scripts/workflows.test.ts` pins those rules: it fails
  a pull request that adds an npm token, `registry-url`, or `--provenance`,
  or drops one of the rules above. `just validate` keeps the package's
  `LICENSE.md` equal to the repository's.

The first version is published by hand, because npm configures a trusted
publisher only on a package that exists; the steps are in the package's
[README](../../../packages/pm-docs-site/README.md#releasing).
