# pm-ship land review minors

- Captured: 2026-12-18 14:06
- Source: agent (R-066 done)
- Kind: tech-debt
- Affects: skills/pm-ship/scripts/azure.ts
- Context: R-066 execute (final review)
- Discuss: no
- Related: R-066, R-074
- Brief: none
- Reviewed: never

## Idea

Minor findings from the R-066 final review. The four code findings (push rejection message, `gh auth status --hostname`, the PM branch in a linked worktree, the PR title from the item) were fixed on the R-066 branch on 2026-12-18. One check remains:

- `skills/pm-ship/scripts/azure.ts` `--title` and `--description` rely on az's `@file` expansion, not yet run against a real `az`; confirm on the first Azure DevOps landing.
