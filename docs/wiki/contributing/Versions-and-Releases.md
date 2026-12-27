# Versions and releases

How the rules version, `package.json`, and the `@purview-dev/pm-docs-site` package version move,
and what the release workflows do with them. Read it before a version bump or a release.

Releases are stable versions only. Prereleases are not used: `scripts/bump-version.ts`,
`scripts/check-version.ts`, the release workflows and the publish workflow refuse a prerelease
version.

## Bumping the version

- Bump the version: `just bump <part>` (`scripts/bump-version.ts`, on the
  SemVer helpers in `scripts/semver.ts`): `patch`, `minor`, `major`, or
  `set <version>`. Raising the major (`major`, or `set` to a new major) is
  a rules bump.
- Check the version against main: `just version-check`
  (`scripts/check-version.ts`; also run on push and in CI on every push and
  pull request to `main`).
- `just bump major` raises the marker, the config template, and
  `package.json` to `<N+1>.0.0`; then run `pm-setup` to install the rules
  here. Every other part keeps the major and writes `package.json` only. The
  repository-only `release` skill (`skills/release/SKILL.md`) picks the part,
  bumps, and commits; it is not installed into consuming projects.

## The rules version

Releases are driven by the `version` field in `package.json`, a stable
SemVer 2.0 version, and its major is the rules/skills version: rules
`version=18` ships as `18.x.y`.

- Versions only move forward in SemVer order (`18.0.0` -> `18.0.1` ->
  `18.1.0` -> `19.0.0`). The script refuses a tagged version, a prerelease,
  and a skipped major. Parsing and comparison still understand historical
  prerelease versions (`26.0.0-pre.14`) so old tags and the version on `main`
  order correctly, but nothing bumps to one.
- `scripts/validate.ts` keeps the versions equal, so the repository runs the
  release it ships: the `package.json` major,
  `skills/pm-init/templates/config.md`, `Rules version` in
  `planning/config.md`, and the section installed in `AGENTS.md` all match
  the `version=N` marker. `pm-setup` writes the last two.
- `scripts/check-version.ts` compares the branch with the version on `main`
  (CI: the pull request base; pre-push: the merge base with `origin/main`).
  The version never goes back, a prerelease version is refused, and a bumped
  version has no `v{version}` tag. A pull request that changes `skills/**`
  must raise the marker past the one on `main`, so released rules are never
  changed in place. A pull request that touches nothing under `skills/`
  (docs, CI, scripts, package metadata, `AGENTS.md`) keeps the rules version;
  it may keep `package.json` or move it forward within that major.
- Every skills change is a rules bump, so a consumer's `pm-resume` asks it
  to run `pm-setup` and the change reaches it. Add a `Version N` line to the
  upgrade notes in `skills/pm-setup/references/upgrade.md` when the rules
  themselves change.

## Releasing the skills

- Every release requires current two-host behavioural evidence; see
  [Behavioural evaluations](../../../evaluations/README.md). Pull request CI
  runs `bun evaluations/release-gate.ts check` whenever `package.json`'s
  version moves, and the release workflow runs it before tagging, so a new
  version cannot merge or publish without evidence matching the exact skills
  and evaluation inputs. `just release-gate` runs the same check locally.
- `.github/workflows/release.yml` creates the `v{version}` tag and a GitHub
  release when `package.json` or `evaluations/release-evidence.json` changes
  on `main`, or when dispatched manually, and skips when the tag already
  exists. Consumers who install from `main` get whatever `main` holds.

## The docs-site package

`packages/pm-docs-site/` is the `@purview-dev/pm-docs-site` npm package
([The docs-site package](../guide/Docs-Site-Package.md)). It has its own
version, in its own `package.json`, outside the rules version, and its own
tag, `pm-docs-site-v<version>`; a change to it needs no rules bump. Its
release follows purview-dev/astroc4: bump the package's `version` and merge
to `main`.

- **Version changes.** `scripts/check-version.ts` (`just version-check`, CI,
  and the pre-push hook) fails a package version that is not stable SemVer
  (`MAJOR.MINOR.PATCH`), is older than the one on `main`, or is bumped to a
  version that is already tagged. Prereleases are not used.
- **Publishing.** `.github/workflows/publish-pm-docs-site.yml` runs when
  `packages/pm-docs-site/package.json` changes on `main`. It fails a version
  that is not stable SemVer and a run outside `main`; it skips, green, when
  the tag exists or the package is `private`. It then tests, type-checks,
  checks the exports, and publishes the stable version to npm under `latest`
  through trusted publishing, with no token. A version already on npm is not
  published again.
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
