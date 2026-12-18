# pm-ship land review minors

- Captured: 2026-12-18 14:06
- Source: agent (R-066 done)
- Kind: tech-debt
- Affects: skills/pm-ship/scripts/host.ts, skills/pm-ship/scripts/github.ts
- Context: R-066 execute (final review)
- Discuss: no
- Related: R-066, R-074
- Brief: none
- Reviewed: never

## Idea

Minor findings from the R-066 final review, deferred:

- `skills/pm-ship/scripts/host.ts:62` a rejected push (for example after the host's "Update branch") reports `error git push: To <url>`, because with `-q` git's first stderr line is `To ...`; report the `! [rejected]` or `error:` line instead.
- `skills/pm-ship/scripts/github.ts:56` `gh auth status` exits 1 when any configured host (a stale GitHub Enterprise login) has a bad token, so a good github.com login reads as signed out; use `gh auth status --hostname <host from the remote>`.
- `skills/pm-ship/scripts/host.ts:134` when the PM branch is checked out in a linked worktree and the main worktree holds the item branch, `git switch` fails after the merge and every rerun repeats it; fall back to the linked-worktree path (sync where the PM branch is checked out, keep the branch, add a Note).
- `skills/pm-ship/scripts/host.ts:90` the PR title, which becomes the squash subject on the PM branch, is the first code commit's subject, often one task's rather than the item's; the spec reads as `<type>(<scope>)` from the commit plus the item title. Decide which.
- `skills/pm-ship/scripts/azure.ts` `--title` and `--description` rely on az's `@file` expansion, not yet run against a real `az`; confirm on the first Azure DevOps landing.
