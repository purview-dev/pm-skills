---
name: pm-delegate
description: Use when authorised independent review, research or parallel development could materially improve a task; never require multiple agents.
---

# pm-delegate

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Read `<pm-setup skill>/references/assurance.md`. One agent is the baseline.
Only delegate when the user and host allow it. If unavailable, run the
same sequence locally and distinguish self-review from independent review.

1. Establish purpose, task dependency graph, ownership, writable paths,
   privacy constraints, budget and cancellation conditions. Do not split
   tightly coupled tasks or parallelize PM-root writes. Parallelize
   independent investigations or disjoint implementation work only.
2. Give each worker explicit bounded context: exact scope/non-goals,
   commit, PS/AC/R/ADR IDs when present, relevant files, required tests,
   writable paths, outputs, stop conditions and escalation route.
   Use product context R-NNN where applicable; no whole chat transcript.
3. For writing workers use distinct workspaces/branches if necessary
   (pm-worktree), or disjoint files if safe. Disable worker writes to
   shared PM state. Read-only reviewers do not implement the correction.
   Never pass credentials or unrelated personal data.
4. Execute dependency-free tasks concurrently; for dependent tasks,
   wait for verified outputs. Collect progress, actual diff, evidence,
   uncertainties and status. A worker's assertion is not evidence.
   Cancel or narrow a failed/stale worker; do not race duplicate writes.
5. Owner reviews and integrates in dependency order using the repository's
   authorised git procedure. Never force merge, overwrite user work or
   create extra PM items. Conflicts or scope changes go to the owner.
6. Re-run relevant tests and final cross-task review at the integrated
   revision. Record budget used, worker contributions, independent
   findings and residual risks. Do not mark incomplete work as done.
