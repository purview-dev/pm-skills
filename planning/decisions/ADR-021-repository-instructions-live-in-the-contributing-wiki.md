# ADR-021 Repository instructions live in the contributing wiki

- Status: accepted
- Date: 2026-12-01
- Category: architecture
- Supersedes: none
- Item: R-048
- Source: none

## Context

This repository's own part of `AGENTS.md`, above the managed section, is 18,352 characters (about 4,600 tokens) and loads in every agent session. `docs/wiki/contributing/` already holds `Development.md` and `Repository-Layout.md`, which repeat part of it and have drifted. Spec: `docs/superpowers/specs/2026-12-01-r-048-agents-md-top-part-design.md`.

## Decision

- The repository's instructions live in `docs/wiki/contributing/`: `Architecture.md`, `Development.md`, `Versions-and-Releases.md`, `Conventions.md`, and `Repository-Layout.md`. They are the one source; the wiki and the docs site render them.
- The top part of `AGENTS.md` is 3,000 characters or less: a repository paragraph, the rules an agent breaks without reading further, and an index table of those files with when to read each.
- `scripts/validate.ts` fails when the top part is over 3,000 characters or a file its index links to is missing.

## Alternatives

- A new agent-only folder (`docs/agents/`): the smallest diff, but the wiki and the agent copy stay duplicated and drift.
- Nested `AGENTS.md` files per folder: loaded only by agents that support nested files, so some agents miss them.

## Consequences

- Every session saves about 3,900 tokens (ADR-008 Context cost is estimated as characters / 4); the context report does not follow wiki links, so the `always` line drops by the full amount.
- An agent reads a wiki page when the index says it applies, as it reads a `pm-setup` reference file (ADR-020 Managed section points to pm-setup reference files).
- The wiki pages are written for agents as well as people, so they are denser.
