# ADR-028 CI fixes ride the open pull request

- Status: accepted
- Date: 2026-12-18
- Category: operations
- Supersedes: none
- Item: R-066
- Source: none

## Context

The Completion record is committed on the item branch before CI runs (Completion rides the branch). Until now, a CI failure meant `pm-revise` (`fix-in-place`) removed the `## Done` line and restored `NOW.md`, the fix landed, and `pm-checkpoint` (`done`) ran again: about three PM commits and several agent turns for every failure. Spec: `docs/superpowers/specs/2026-12-18-pm-ship-land-design.md` (user choice, 2026-12-18).

## Decision

After `pm-checkpoint` (`done`), a failed check is fixed on the same pull request:

- `pm-ship` fixes the failure in the item's scope, commits it on the branch, re-checks every `Done when` line, and pushes; the Completion record stays.
- The item reopens with `pm-revise` (`fix-in-place`) only when `Fix attempts` in `## Landing` run out or `Done when` no longer passes.
- Changes `commit.md`, Completion rides the branch, step 4.

## Alternatives

- Reopen on every failure (the previous rule): always exact, but about three PM commits per failure.
- Fix without re-checking `Done when`: fewer steps, but a fix could break a check the record claims.

## Consequences

- `LOG.md` can show an item done while its pull request is still red; the Pending pull request rule already treats it as waiting.
- Fix commits are code commits on the branch; `pm-ship` writes no PM file.
