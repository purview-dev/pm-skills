---
name: pm-ship
description: Use as the finish stage of a pm-* item, after pm-checkpoint done, or when the user asks to land, ship, or merge the item's branch, open or watch its pull request, or set auto-merge or auto-complete on GitHub or Azure DevOps. Pushes the item branch, opens the pull request, monitors its checks, sets host auto-merge or auto-complete when policy allows, merges when every check passes, fixes failed checks on the same pull request, then switches to the PM branch, syncs it, and deletes the item branch.
---

# pm-ship

Land a closed item's branch: push it, open its pull request, watch it, and
merge it, on GitHub (`gh`) or Azure DevOps (`az repos`), then sync the PM
branch. It is the `finish` stage (Non-interruption rule 11), a workflow
step, not a PM state skill: it writes no PM file and makes no PM commit
(ADR-027).

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md`
once per session, before the first step, and follow their Shared
definitions, Non-interruption rules (rule 11 grants this skill's git and
host commands), Asking the user, and Communication contract. PM root is its
`PM state directory` setting (default `planning/`).

## Modes

| Mode | When | Effect |
| --- | --- | --- |
| `land` | The finish stage, after `pm-checkpoint` (`done`); the user asks to land, ship, or merge the item | Push, open, monitor, merge, sync; fix failed checks on the same pull request |
| `auto` | Authorised autonomous or hybrid landing | Same verified landing pipeline; no override of merge policy or scope |

## Settings

`## Landing` in `<PM root>/config.md`; a missing section or key means its
default:

| Key | Values | Default |
| --- | --- | --- |
| `Host` | `auto` (from the PM branch's remote URL), `github`, `azure-devops` | `auto` |
| `Merge` | `manual` (push and open, then stop with the link; landing needs explicit authority), `auto` (standing authority to run this finish step after `done` and merge on green) | `manual` |
| `Merge method` | `squash`, `merge`, `rebase` (Azure DevOps falls back to `merge`) | `squash` |
| `Fix attempts` | a whole number | `2` |
| `Check timeout` | `<n> minutes` one run polls before it returns `pending` | `30 minutes` |

## Guard

- Apply `<pm-setup skill>/references/orchestration.md` to publish and merge
  independently. `## Landing` `Merge: auto` is standing authority for both
  publish and merge within that landing policy, in every interaction mode;
  do not ask again when invoked after `pm-checkpoint` (`done`). If publish
  is not authorised, report and wait. If only
  publishing is authorised, use host.ts open, never land. If merge is
  authorised but config says manual, open and stop; do not override policy.

- If `<PM root>/config.md` is missing: `No managed PM state at <PM root>. Delivery planning is not initialized.`
  Stop.
- Run only in the session that owns the item, on its branch, after
  `pm-checkpoint` (`done`) wrote its `## Done` line (Non-interruption rules
  2 and 11). The script refuses the PM branch, a branch with no `## Done`
  line, and uncommitted changes; never bypass preflight. For a classified
  failure follow shared recovery.md: classify exact dirty paths, offer
  or perform an authorised scoped verified commit, preserve foreign work,
  repeat verification/completion for a changed revision, then retry preflight.
- `gh` or `az` (with the `azure-devops` extension) must be installed and
  signed in. When the script reports one missing or signed out, name the
  available approved alternative first. If sign-in is necessary, ask only
  for the missing authentication action; never expose credentials.

## Steps (`land` or `auto`)

1. For PR-only scope substitute `open` for `land`. Run `bun <this skill>/scripts/host.ts land --wait <Check timeout> --root . --pm-root <PM root> --json`
   (`<Check timeout>` as a number of minutes). It pushes the branch (never
   `--force`), finds or opens the pull request, sets auto-merge or
   auto-complete only when something required is still pending, merges
   with the head pinned when every check on the head passed, required or
   not, and after the merge switches to the PM branch, runs PM sync, and
   deletes the item branch. Each run returns one status; running it again
   is safe.
   For rules 26+, the script requires a current verification receipt and pins
   the PR to the locally verified HEAD. It does not enable host auto-merge;
   run again to poll, or rely on separately configured required host checks.
2. On `checks-failed`, with attempts left (`Fix attempts`, counted in this
   run of the skill): read each failing check's name, link, and log from the
   JSON; fix the cause in the item's scope with the debugging skill the
   workflow uses; commit on the branch with a conventional message;
   re-check every `Done when` line in the item's `## Done` record and spec.
   For rules 26+, reopen via pm-revise fix-in-place and repeat pm-verify and
   checkpoint completion before pushing; never reuse the old receipt.
   For earlier rules, run step 1 again. The completion record stays (ADR-028). When a
   `Done when` line no longer passes, or the attempts run out, stop: reply
   `<ID> <title>: checks still fail after <n> fixes. <url>` and run
   `pm-revise` (`fix-in-place`), which reopens the item.
3. On `pending` or `auto-set`, continue monitoring within the approved
   timeout and scope. At the timeout, persist the PR, verified head and
   exact polling action; resume that action when the host supports it.
   Never claim another item on a pending PR in a bounded landing run.
4. On `conflict`, `blocked` or `error`, classify the returned blocker
   code or observed cause through recovery.md; repair and retry only within
   scope. On `opened` (`Merge: manual`), `awaiting-review`, or a remaining
   blocker, report the line and exact next action. Stay on the branch
   (`<pm-setup skill>/references/branch.md`: Feature branches, rule 5).
5. On `merged`, report it and its notes (a linked worktree to remove, a
   branch not deleted), and name the next claimable item as the next
   action, with `pm-next`. You are back on the PM branch and synced with no
   item active; when invoked automatically after `done` under `Merge: auto`,
   return control to that caller, which retries its claim only after this
   merge and sync. Continue only an authorised bounded batch after
   checking its remaining scope, recording the merge and successful sync
   and loading fresh item context; otherwise stop. Pending checks, manual
   review, policy blocks and timeouts never trigger another claim.

A fix commit is code, not PM state: `pm-ship` never stages or commits the
PM root, bypasses a policy, rebases, merges locally, or removes a worktree.

## Output

```markdown
## Landed

- Status: <merged | opened | auto-set | pending | awaiting-review | checks-failed | conflict | blocked | error>
- PR: <url | none>
- Host: <GitHub | Azure DevOps>
- Fixes: <n commits | none>

## Next

- <Next outcome, status and observable check; omit if none>

## Note

- <the script's notes, the failing checks, a linked worktree to remove>
```
