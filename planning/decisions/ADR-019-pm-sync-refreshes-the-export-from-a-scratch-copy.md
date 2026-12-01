# ADR-019 PM sync refreshes the export from a scratch copy

- Status: accepted
- Date: 2026-12-01
- Category: tooling
- Supersedes: none
- Item: R-051
- Source: none

## Context

A PM sync carry (ADR-004) onto a PM branch that no worktree has checked out leaves `<PM root>/planning.json` stale, and the message tells the user to run `pm-export` (R-044 final review, finding 2b). The export is derived, and a PM commit must never leave it behind the Markdown it changed. Spec: `docs/superpowers/specs/2026-12-01-pm-sync-review-minors-design.md`.

## Decision

When the PM branch is not checked out, `pull` refreshes the export from a scratch copy:

- It writes the carry tree's PM root to a temp folder with `git ls-tree -r` and `git cat-file`. This is a plain folder, not a worktree.
- It runs `pm-export` `write` there with `GIT_DIR` set to the repository's common git dir and the new `--branch <PM branch> --head <carry sha>` flags.
- It stores the two derived files with `git hash-object -w`, puts them in a scratch index, and builds the carry with `commit-tree` from that tree.
- It is best effort: when the refresh fails, the carry keeps the stale export and the message keeps its `run pm-export` warning.

## Alternatives

- **Won't fix.** The warning stays, and the next PM commit on the PM branch refreshes the export (Committing PM state, step 6). Rejected by the user: until then, the export is behind its Markdown.
- **A temporary worktree.** Rejected: PM skills never create or remove worktrees (Non-interruption rule 6).

## Consequences

- `hash-object -w` joins PM sync's allowed commands, in Non-interruption rule 6 and the `sync.ts` header. It writes only to the object database.
- `export.ts write` gains `--branch` and `--head`, so an export built outside a checkout records the right source.
- A carry never leaves the export stale while the exporter succeeds.
