# pm-ship land: push, open, monitor, merge, sync (R-066) — design

- Item: R-066 Landing: pm-ship land on GitHub and Azure DevOps
- Brief: `planning/briefs/2026-12-18-agentic-delivery.md`
- Milestone: M7 Agentic delivery (serves V6)
- Branch: `feat/r-066-landing-pm-ship-land-on-github-and-azure-devops`
- ADRs: ADR-004, ADR-019, ADR-023, ADR-025, ADR-008 (read); ADR-027 and ADR-028 (proposed by this design)

## Intent

In a consuming repository, the finish step stops at a four-option menu and
never waits for CI, merges, or syncs. A human must act between the close
commit and the next item, often for hours (brief, Who and evidence). R-066
ships one skill, `pm-ship`, whose `land` mode takes a closed item's branch
from push to merged and synced on GitHub and Azure DevOps, so the user stops
pushing, opening, and merging by hand (inbox 2026-11-30-1630, user: "always
push branch and always create PR"). It is the base R-074's agentic loop
calls.

## Goals

- After `pm-checkpoint` `done`, `pm-ship` `land` pushes the item branch and
  opens the pull request with no question.
- With `Merge: auto`, it sets GitHub auto-merge or Azure DevOps
  auto-complete when policy allows, otherwise watches the checks and merges
  when they pass.
- A failed check is fixed on the same pull request, up to `Fix attempts`,
  without reopening the item (ADR-028).
- A required review stops with `awaiting review` and the PR link; it is the
  one human gate left.
- After the merge: switch to the PM branch, run PM sync (`sync.ts pull`),
  delete the local item branch.

## Non-goals

- The agentic loop, fresh context per item, and pipelining (R-074).
- Detecting the host's CLI sign-in and branch protection in `pm-setup`, and
  asking the autonomy level (R-071). R-066 reads `## Landing` and works
  without it.
- `Agent-shaped merge` (R-071) and `Wait: background | pipeline` (R-074).
- Hosts other than GitHub and Azure DevOps.

## Anti-goals

- Bypassing a branch policy: no `--admin`, no `--bypass-policy`, no
  force-push (STRATEGY.md Not doing, 2026-12-18).
- Rebasing, merging the base into the branch, or resolving conflicts
  automatically (Non-interruption rule 6 still forbids it); a conflict stops.
- A PR that contains only PM state (commit.md step 3 still applies).
- Merging a PR before every check reported on its head commit has finished
  and passed, required or not (user, 2026-12-18), or whose head is not the
  commit whose checks passed.

## Constraints

- Dependency-free Bun TypeScript (`node:` and `bun:` only), like
  `sync.ts`, `export.ts`, and `lint.ts`.
- Framework-neutral: the lifecycle reaches the skill only through the
  Handoffs table's `finish` row; the rules name it only to grant and bound
  its git and host commands (rule 11, commit.md, branch.md).
- Every change under `skills/` is a rules bump: `main` is `23.0.1-pre.2`
  (a prepatch line), so `just bump premajor` to `24.0.0-pre.1`, then
  `pm-setup`, and a `Version 24` upgrade note.
- `bun test skills/pm-ship/` stays fast (under 10 s per file) so it runs in
  `just test` and `just verify`; it never calls the network or a real host.
- Context budgets (AGENTS.md Performance): repository `always` is at its
  2,600 cap and installed `always` at its 2,100 cap (`scripts/performance.test.ts`).
  The new managed-section row must fit by trimming other rows, or the caps
  rise by the measured number with a `Version 24` note (ADR-008).
- `SKILL.md` read at one step is 5,000 estimated tokens or less; host
  detail lives in `references/` if needed.

## Approaches

| Approach | Trade-off | Verdict |
| --- | --- | --- |
| Resumable step script (`host.ts land`) plus a thin skill loop for fixes | Testable with an injected fake runner; each run is short and safe to repeat; the agent only fixes code | **Chosen** (agent's call; the user handed over the how) |
| Script that blocks until merged | Cannot fix code, so it exits on failure anyway; holds the session for long consumer CI | Rejected |
| Prose only (agent runs `gh` and `az` from instructions) | Smallest | Rejected: no fake-CLI tests; host differences in prose; `Done when` requires `host.ts` |

CI-fix flow (user's choice, 2026-12-18): **keep the item closed**. Fix commits
ride the open PR and `Done when` is re-checked before the merge; the item
reopens with `pm-revise` (`fix-in-place`) only when the fix attempts run out.
Rejected: today's rule (reopen on every failure), which costs about three PM
commits per failure.

## Design

### Files

| Path | Change |
| --- | --- |
| `skills/pm-ship/SKILL.md` | New. `land` mode; `auto` is named as reserved for R-074. |
| `skills/pm-ship/scripts/host.ts` | New. CLI and library: `land`, `status`; GitHub and Azure DevOps adapters. |
| `skills/pm-ship/scripts/host.test.ts` | New. Fake runner tests per host and per status; local git with a bare remote. |
| `skills/pm-setup/references/pm-init/templates/config.md` | `finish` row names `pm-ship` (`land`); new `## Landing` section with defaults. |
| `skills/pm-docs/references/pm-lint/scripts/structure.ts`, `skills/pm-docs/references/pm-lint/references/rules.md`, `skills/pm-docs/references/pm-lint/scripts/rules.ts`, tests | `config/landing` rule: checks the values only when `## Landing` exists. It is not added to `config/optional-sections`, so existing installs get no warning (agent call, 2026-12-18; `pm-setup` writes the section in R-071). |
| `skills/pm-setup/references/workflow.md` | New rule 11: the pm-ship carve-out; rule 6 names it (below). |
| `skills/pm-setup/references/commit.md` | "PM skills never push" names the pm-ship exception; Completion rides the branch step 4 becomes ADR-028. |
| `skills/pm-setup/references/branch.md` | Rule 5: after the host reports merged, pm-ship moves to the PM branch. |
| `skills/pm-setup/references/AGENTS-section.md`, `README.md`, `skills/pm-setup/SKILL.md` inventory, `skills/pm-help/SKILL.md` tables | List `pm-ship`. |
| `skills/pm-setup/references/upgrade.md` | `Version 24` note: what changed, and "set the `finish` row to `pm-ship` to use it". |
| `planning/config.md` (this repo, through `pm-setup`) | Rules version 24; finish row and `## Landing` (`Merge: auto`). |
| `planning/decisions/` | ADR-027, ADR-028 (proposed, through `pm-adr new`). |

### `## Landing` (config.md)

```markdown
## Landing

- Host: auto
- Merge: manual
- Merge method: squash
- Fix attempts: 2
- Check timeout: 30 minutes
```

- `Host`: `auto` (from the PM branch's remote URL: `github.com` → GitHub;
  `dev.azure.com` or `*.visualstudio.com` → Azure DevOps; anything else →
  `error`), `github`, or `azure-devops`.
- `Merge`: `manual` pushes and opens the PR, then stops with its link;
  `auto` also sets auto-merge or auto-complete, or watches and merges.
- `Merge method`: `squash`, `merge`, or `rebase`. Azure DevOps through `az`
  supports `squash` and `merge`; `rebase` there falls back to `merge` with a
  Note.
- `Fix attempts`: a whole number, 0 or more.
- `Check timeout`: minutes one `land` run polls before it returns `pending`.
- A missing section means these defaults. A missing key means its default.

### `host.ts`

CLI: `bun <pm-ship skill>/scripts/host.ts land|status --root <worktree>
--pm-root <PM root> [--wait <minutes>] [--interval <seconds>] [--json]`.

Library: `land(opts, runner)` and `status(opts, runner)`, where `runner`
runs a command and returns `{ status, stdout, stderr }`. The CLI passes a
`spawnSync` runner; tests pass a fake that matches argv and returns scripted
output, so the same code paths run with fake `gh` and `az`.

`land` does, in order, stopping at the first status it can return:

1. **Guard.** The current branch is not the PM branch, has a `## Done` line
   in `LOG.md` whose `Result: branch <branch>` matches, and the worktree is
   clean. Otherwise `error` with the reason.
2. **Host.** Resolve from `## Landing` and the remote. Check the CLI
   exists (`gh --version`, `az --version` and the `azure-devops`
   extension). Otherwise `error: <cli> is not installed` or `not signed in`.
3. **Push.** `git push -u <remote> <branch>` when the branch has no upstream
   or is ahead of it. Never `--force`.
4. **Open.** Find the open PR for the branch; create it when there is none.
   Title: the item's conventional subject `<type>(<scope>): <title> (<ID>)`
   taken from the branch's first non-`docs(pm)` commit subject when it has
   one, else `feat: <title> (<ID>)`. Body: the item's `## Done` line, its
   `Done when` checks, and the spec and plan paths. Base: the PM branch.
   With `Merge: manual`, return `opened <url>`.
5. **Auto.** With `Merge: auto`, request host auto-merge or auto-complete
   only when the host reports something required still pending (GitHub
   `mergeStateStatus` `BLOCKED`; Azure DevOps a required policy not yet
   `approved`). Otherwise the host merges at once, before optional checks
   finish: `gh pr merge --auto` merges a `CLEAN` or `UNSTABLE` PR
   immediately. In every other state, watch.
6. **Poll** until a terminal state or `--wait` minutes, every `--interval`
   seconds (default 30): read the PR state and map it (table below). The
   merge gate (user, 2026-12-18): **every check reported on the head commit
   has finished and passed, required or not**, review is not required, and
   the PR is mergeable. When watching and the gate holds, merge with the head
   SHA pinned. When auto-merge or auto-complete is set and an optional check
   fails before the host merges, cancel it (`gh pr merge --disable-auto`,
   `az repos pr update --auto-complete false`) and return `checks-failed`.
7. **Merged.** Fetch. When `--root` is the main worktree: `git switch <PM
   branch>`, run PM sync `pull` (imported from
   `skills/pm-session/references/pm-next/scripts/sync.ts`, resolved from the installed skill path),
   then `git branch -D <item branch>`. When the item branch is checked out in
   a linked worktree (`git worktree list`; `NOW.md` `Session: <branch>
   (worktree <path>)`), run PM sync `pull` with `--root <main worktree>`,
   which already handles a PM branch checked out elsewhere; leave the linked
   worktree and its branch, and return the Note `Remove <path>: git worktree
   remove <path>, then git branch -D <item branch>` (agent call, 2026-12-18:
   removing worktrees stays outside pm-ship). Delete the remote branch only
   when the host did not (GitHub `--delete-branch`, Azure DevOps
   `--delete-source-branch`). Return `merged <url>`.

Statuses (one line, plus `--json`; exit code in brackets):

| Status | Meaning | Exit |
| --- | --- | --- |
| `merged <url>` | Merged, synced, local branch deleted | 0 |
| `opened <url>` | `Merge: manual`; PR open | 0 |
| `auto-set <url>` | Auto-merge or auto-complete set; the host merges when policy passes; `--wait` ran out first | 0 |
| `pending <url>` | Checks still running when `--wait` ran out | 0 |
| `awaiting-review <url>` | A required review is missing or changes were requested | 2 |
| `checks-failed <url>` | One or more checks failed; JSON holds each failing check's name, link, and up to 100 lines of its log when the host gives one | 3 |
| `conflict <url>` | The PR cannot merge (conflict, or behind a base that requires up to date) | 4 |
| `blocked <url> <reason>` | Draft, a policy that is neither checks nor review, or the host refused | 5 |
| `error <reason>` | Guard, CLI, sign-in, or git failure | 1 |

Host mapping:

| Question | GitHub (`gh`) | Azure DevOps (`az repos`) |
| --- | --- | --- |
| Find | `gh pr list --head <branch> --state open --json number,url` | `az repos pr list --source-branch <branch> --status active -o json` |
| Create | `gh pr create --base --head --title --body-file` | `az repos pr create --source-branch --target-branch --title --description --delete-source-branch true [--squash]` |
| Auto | `gh pr merge <n> --auto --<method> --delete-branch` | `az repos pr update --id <n> --auto-complete true [--squash]` |
| State | `gh pr view <n> --json state,url,isDraft,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,headRefOid` | `az repos pr show --id <n>`, `az repos pr policy list --id <n>`, and `az pipelines runs list --branch refs/pull/<n>/merge` and `--branch refs/heads/<branch>`, filtered to the head commit (`sourceVersion`), so pipelines not attached as a policy count too |
| Checks pending | a rollup entry not yet `COMPLETED`, required or not | a policy evaluation `queued` or `running`, or a pipeline run on the head not `completed` |
| Checks failed | a rollup entry with conclusion `FAILURE`, `CANCELLED`, `TIMED_OUT`, or `ACTION_REQUIRED`; log `gh run view <run> --log-failed` | a policy evaluation `rejected`, or a pipeline run on the head with result `failed` or `canceled`; its link |
| Review required | `reviewDecision` `REVIEW_REQUIRED` or `CHANGES_REQUESTED` | a reviewer policy (`Minimum number of reviewers`, `Required reviewers`) not `approved` |
| Merge | `gh pr merge <n> --<method> --match-head-commit <sha> --delete-branch` | `az repos pr update --id <n> --status completed [--squash]` |
| Merged | `state` `MERGED` | `status` `completed` |
| Conflict | `mergeable` `CONFLICTING`, or `mergeStateStatus` `BEHIND` | `mergeStatus` `conflicts` |

### `SKILL.md` (`land`)

Read `rules.md` and `workflow.md` once per session.

1. Run `host.ts land --wait <Check timeout>`.
2. On `checks-failed`, with attempts left (counted in this run of the
   skill): read the failure from the JSON, fix it in the item's scope with
   the debugging skill the workflow uses, commit on the branch with a
   conventional message, re-check every `Done when` line, then run step 1
   again. When `Done when` no longer passes, or the attempts run out, stop:
   reply `<ID> <title>: checks still fail after <n> fixes. <url>` and run
   `pm-revise` (`fix-in-place`), which reopens the item (ADR-028).
3. On `pending` or `auto-set`, report it and the one next action: run
   `pm-ship land` again (or wait for the host to merge).
4. On `awaiting-review`, `conflict`, `blocked`, or `error`, report the line
   and one next action. Stay on the branch (`branch.md` rule 5).
5. On `merged`, report it, and name the next claimable item as the next
   action (`pm-next`). Never claim it: R-074 does that in agentic mode.

A fix commit is code, not PM state; `pm-ship` itself writes no PM file and
makes no PM commit.

### Rule changes

- **Rule 11** (`workflow.md`, new, beside rule 9's `pm-docs-site` carve-out;
  agent call, 2026-12-18): "`pm-ship` is the `finish` stage, a workflow
  step, not a PM state skill, so rule 6 does not bind it. It runs in the
  owning session on the item branch after `pm-checkpoint` (`done`). It may
  fix code in the item's scope and commit it on the branch, run `git push -u
  <remote> <item branch>` (never `--force`), the host CLI's pull request and
  pipeline commands (`gh pr`, `gh run view`, `az repos pr`, `az pipelines
  runs`), and, after the host reports the PR merged, `git switch <PM
  branch>`, PM sync `pull`, and `git branch -D <item branch>`. It never
  writes the PM root, bypasses a policy, rebases, merges locally, or removes
  a worktree." Rule 6's list of state-changing commands names rule 11 as an
  exception, as it does PM sync.
- **commit.md**: "PM skills never push" gains "except `pm-ship`, which
  pushes the item branch". Completion rides the branch, step 4, becomes:
  "If CI fails, `pm-ship` fixes it on the same pull request, re-checks
  `Done when`, and pushes; the record stays. Only when `Fix attempts` run
  out, or `Done when` fails, does `pm-revise` (`fix-in-place`) remove the
  `## Done` line and restore `NOW.md` (ADR-028)."
- **branch.md** rule 5: "Once the host reports the pull request merged,
  `pm-ship` switches to the PM branch and runs PM sync; otherwise a switch
  to the PM branch runs **Pull latest** first."

### ADRs (proposed, through `pm-adr new`)

- **ADR-027 pm-ship lands item branches through the host CLI.** One
  resumable script per host behind one interface; the only skill that pushes
  or merges; never bypasses a policy. Alternatives: blocking loop; prose
  only; host REST APIs (rejected: tokens and auth handling the CLIs already
  do).
- **ADR-028 CI fixes ride the open pull request.** The completion record
  stays; the item reopens only when the fix attempts run out. Supersedes no
  ADR; changes commit.md step 4. Alternative: reopen on every failure.

### Tests (`host.test.ts`)

A fake runner per test answers `gh` and `az` argv with scripted JSON,
in sequence, and records every call; git runs for real in a temp repository
with a local bare remote (fast, offline). Cases, for each host:

1. `Merge: manual`: pushes, creates the PR with the title and body, returns
   `opened`.
2. Auto allowed: requests auto-merge (GitHub) or auto-complete (Azure
   DevOps) with the merge method; the next poll reports merged → switch,
   `sync.ts pull`, `git branch -D`; returns `merged`.
3. Watch path (GitHub with nothing required pending): every check passes →
   merges with `--match-head-commit`; returns `merged`.
4. Required review: returns `awaiting-review`, no merge call.
5. Failed check: returns `checks-failed` with the check name and log lines.
6. Conflict: returns `conflict`, no merge call.
7. Guards: no `## Done` line for the branch, on the PM branch, dirty
   worktree, CLI missing → `error`; never a push.
8. Re-run after `opened`: finds the existing PR, does not create another.
9. `Merge method: rebase` on Azure DevOps: merge commit with a Note.
10. Merge gate: an optional (not required) check still running or failed
    blocks the merge in the watch path; with auto-merge set, an optional
    check failure cancels auto-merge and returns `checks-failed`.
11. GitHub `CLEAN` or `UNSTABLE` (nothing required pending): no `--auto`
    call; watches instead.
12. Azure DevOps pipeline run on the head that is not a policy: pending
    blocks the merge; failed returns `checks-failed`.
13. Linked worktree: after merged, PM sync runs against the main worktree,
    with no switch and no branch delete, and the Note names the cleanup
    command.

The fix loop is the agent's work in `SKILL.md`; its contract (attempt count,
re-check, stop with `pm-revise`) is pinned by `scripts/validate.ts` or a
`skill.test.ts` text check, as `pm-next/scripts/skill.test.ts` does.

## Left to the builder

- Exact JSON field names in `--json` output, and the log tail length.
- How `host.ts` locates `sync.ts` (relative import from the sibling installed
  skill, as installs keep skills side by side).
- Trimming which managed-section rows, or raising the caps with the measured
  number, whichever keeps the rows readable.
- Whether `status` is a separate command or `land --no-merge`; at least one
  read-only path is needed for R-074.
