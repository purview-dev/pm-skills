# ADR-026 Docs sites follow the latest tag

- Status: accepted
- Date: 2026-12-05
- Category: architecture
- Supersedes: ADR-005
- Item: none
- Source: none

## Context

ADR-005 moved every docs site onto `@purview-dev/pm-docs-site` and pinned the
installed release exactly in `package.json`, so two builds of the same commit
matched. The package is still pre-1.0 and ships fixes and pages often: a pinned
site only moves when someone remembers to run an update, and a caret range
written by `bun add pkg@latest` silently stops matching at the next prerelease
line or major. The maintainer wants sites to follow releases without a version
to chase (brief `planning/briefs/2026-11-17-docs-site-package.md`, rules 23).

## Decision

Every docs site is a four-file consumer of `@purview-dev/pm-docs-site`, as
ADR-005 decided, and its dependency is the `latest` dist-tag, never a version
or a range:

- `"dependencies": { "@purview-dev/pm-docs-site": "latest" }` in the site's
  `package.json`, written by the skill's `consumer.ts` (`write`, `migrate`).
- `bun install` resolves the tag and writes `bun.lock`, which records what a
  checkout built, so `bun install --frozen-lockfile` stays repeatable until the
  site updates; `bun update @purview-dev/pm-docs-site` follows the tag.
- A repository that develops the package, this one included, keeps a `file:`
  path, which the same rule allows.
- `pm-docs-site check` warns, without failing, when a site pins a version, and
  the skill reports `dependency pinned (<spec>)`.
- The consumer docs and the package README show `"latest"`; `scripts/validate.ts`
  fails when either states a version.

## Alternatives

- Keep pinning exactly: reproducible per commit, but a site ages until someone
  updates it, and this package changes often.
- Write a caret range: what `bun add pkg@latest` does, but a range stops
  matching at the next minor line once a stable release exists, so the site
  would silently stop following releases.
- Compare against npm on every `check`: needs network access in a build tool
  that is otherwise offline and reads only local files.

## Consequences

- A site takes the newest release on install and on `bun update`; a bug in a
  release reaches every site that updates without a version change.
- Builds are repeatable from a lock, not from `package.json`: two checkouts
  agree only when their `bun.lock` files agree.
- The skill, the check, the docs, and the scaffold agree on one rule, and
  `scripts/validate.ts` plus `pm-docs-site check` keep them there.
