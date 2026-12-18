# ADR-027 pm-ship lands item branches through the host CLI

- Status: proposed
- Date: 2026-12-18
- Category: tooling
- Supersedes: none
- Item: R-066
- Source: none

## Context

In a consuming repository the finish step stops at a four-option menu and never waits for CI, merges, or syncs, so a human acts between the close commit and the next item (`planning/briefs/2026-12-18-agentic-delivery.md`). Consumers host on GitHub and Azure DevOps. GitHub auto-merge merges at once when nothing is required, even with optional checks running, and Azure DevOps policy evaluations miss pipelines that are not attached as a policy. Spec: `docs/superpowers/specs/2026-12-18-pm-ship-land-design.md`.

## Decision

`pm-ship` (`land`) is the `finish` stage and lands the item branch through the host CLI:

- One resumable script, `skills/pm-ship/scripts/host.ts`, with a GitHub (`gh`) and an Azure DevOps (`az repos`, `az pipelines`) adapter behind one interface. Each run pushes, opens the pull request when there is none, and returns one status: `merged`, `opened`, `auto-set`, `pending`, `awaiting-review`, `checks-failed`, `conflict`, `blocked`, or `error`.
- It requests host auto-merge or auto-complete only when the host reports something required still pending; otherwise it watches and merges itself with the head SHA pinned.
- The merge gate: every check reported on the head commit has finished and passed, required or not; review is not required; the pull request is mergeable.
- After the merge it switches to the PM branch, runs PM sync `pull` (ADR-004), and deletes the local item branch; from a linked worktree it syncs the main worktree and names the cleanup command.
- It is the only skill that pushes or merges (Non-interruption rule 11). It never bypasses a policy, force-pushes, rebases, merges locally, removes a worktree, or writes the PM root.

## Alternatives

- A script that blocks until merged: it cannot fix code, so it exits on a failure anyway, and it holds the session through long consumer CI.
- Prose only, the agent running `gh` and `az` from instructions: smallest, but untestable with fake CLIs, and the host differences live in prose agents misread.
- Host REST APIs: token and auth handling that the CLIs already do.
- Do nothing: the human keeps pushing, opening, and merging every item.

## Consequences

- Consumers need `gh` or `az` (with the `azure-devops` extension) signed in; without them `land` returns `error` and nothing is pushed.
- A flaky optional check blocks the merge, by design.
- Adding a host means adding an adapter and its tests.
