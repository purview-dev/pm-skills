# R-051 deferred PM sync review minors

- Captured: 2026-12-01 10:53
- Source: agent (R-051 done)
- Kind: tech-debt
- Affects: skills/pm-next/scripts/sync.ts
- Context: R-051 execute
- Discuss: no
- Related: none
- Brief: none
- Reviewed: never

## Idea

Six minors from the R-051 final review, deferred. (1) `refreshFromTree` creates its temp folder outside the `try` and removes it in `finally`; a Windows EBUSY on `rmSync` throws after `branch -f`, so `pull` reports a failure for a carry that landed. (2) The export's `source.head` is the pre-refresh carry SHA, which no branch reaches; use `<remote>/<PM branch>` and update ADR-019. (3) The plan-path regex in `refreshFromTree` keeps backticks and can match the NOW.md comment template, so the carried export can get `plan: null`. (4) The `; run pm-export` note shows when the repository has no `planning.json`. (5) The autocrlf test commits with `autocrlf=true` already set; there is no test for a CRLF blob pulled under `autocrlf=true`, or for autocrlf with the scratch copy. (6) Non-interruption rule 6's PM sync command list omits `read-tree`, `update-index`, `write-tree` on a scratch index, and `add` (this predates R-051).

## Links

- skills/pm-next/scripts/sync.ts
- planning/decisions/ADR-019-pm-sync-refreshes-the-export-from-a-scratch-copy.md
