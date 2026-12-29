# pm-ship land Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship `pm-ship` (`land`): push the closed item's branch, open its pull request, set auto-merge or auto-complete or watch and merge, and sync `main` afterwards, on GitHub and Azure DevOps (R-066).

**Architecture:** A resumable Bun script (`skills/pm-ship/scripts/host.ts`) runs one pass per call and returns one status. Host differences sit behind one `HostAdapter` interface (`github.ts`, `azure.ts`); the pure parts (config, host detection, the merge gate) sit in `landing.ts`. `SKILL.md` drives the fix loop for `checks-failed`. New Non-interruption rule 11 grants and bounds its commands (ADR-027); CI fixes ride the open PR (ADR-028).

**Tech Stack:** Bun TypeScript, `node:` and `bun:` only; `bun:test`; `gh`; `az` with the `azure-devops` extension.

**Spec:** `docs/superpowers/specs/2026-12-18-pm-ship-land-design.md`

## Global Constraints

- Dependency-free: imports from `node:` and `bun:` only (like `skills/pm-session/references/pm-next/scripts/sync.ts`).
- Tests never call the network or a real `gh`/`az`: host commands go through an injected `Runner`; git runs for real against a local bare remote. Every test file runs in under 10 s.
- Merge gate (user, 2026-12-18): every check reported on the head commit has finished and passed, required or not; review not required; mergeable.
- Never `--force`, `--admin`, `--bypass-policy`, rebase, local merge, worktree removal, or a write under the PM root from `pm-ship` (ADR-027, STRATEGY.md Not doing).
- Request host auto-merge/auto-complete only when the host reports something required still pending (GitHub `mergeStateStatus` `BLOCKED`; Azure DevOps a blocking policy `queued` or `running`).
- `## Landing` defaults: `Host: auto`, `Merge: manual`, `Merge method: squash`, `Fix attempts: 2`, `Check timeout: 30 minutes`.
- Statuses and exit codes: `merged` 0, `opened` 0, `auto-set` 0, `pending` 0, `error` 1, `awaiting-review` 2, `checks-failed` 3, `conflict` 4, `blocked` 5.
- Rules bump: `just bump premajor` (23.0.1-pre.2 to 24.0.0-pre.1), `pm-setup` installs rules 24 here, `Version 24` note in `skills/pm-setup/references/upgrade.md`.
- Budgets (AGENTS.md Performance, ADR-008): repository `always` ≤ 2,600, installed `always` ≤ 2,100 (`scripts/performance.test.ts`); a SKILL.md read at one step ≤ 5,000 estimated tokens.

## Review Focus

- Remote URL forms: `git@github.com:o/r.git`, `https://github.com/o/r`, `git@ssh.dev.azure.com:v3/org/proj/repo`, `https://org@dev.azure.com/org/proj/_git/repo`, `https://org.visualstudio.com/proj/_git/repo` must all detect; a local path or another host must be `error` unless `Host` is set (test in Task 1).
- A host CLI that prints a non-JSON error (not signed in, rate limited, network down) must give `error <reason>` with its first stderr line, never a thrown exception or stack trace (tests in Tasks 2, 3).
- The head moved between the passing poll and the merge call (`gh` refuses `--match-head-commit`; Azure DevOps head changed on re-read) must keep polling, not `error` (tests in Tasks 2, 3, 4).
- A re-run after the PR already merged (cleanup interrupted) must find the merged PR and finish cleanup, never open a second PR (test in Task 4).
- A PR title from a very long or `docs(...)` commit subject must fall back or truncate to 120 characters (test in Task 4).

---

### Task 1: Landing config, host detection, and the merge gate

**Files:**

- Create: `skills/pm-ship/scripts/landing.ts`
- Test: `skills/pm-ship/scripts/landing.test.ts`

**Interfaces:**

- Produces:
  - `type HostName = "github" | "azure-devops"`
  - `type Status = "merged" | "opened" | "auto-set" | "pending" | "awaiting-review" | "checks-failed" | "conflict" | "blocked" | "error"`
  - `const EXIT: Record<Status, number>` (values from Global Constraints)
  - `interface Landing { host: "auto" | HostName; merge: "manual" | "auto"; mergeMethod: "squash" | "merge" | "rebase"; fixAttempts: number; checkTimeoutMinutes: number }`
  - `parseLanding(configText: string): Landing` — reads `## Landing` bullets; a missing section or key takes its default; an invalid value throws `LandingError` naming the key.
  - `parsePmBranch(configText: string): string` — `PM branch` from `## Commits`, default `main`.
  - `detectHost(remoteUrl: string): HostName | null`
  - `interface Check { name: string; state: "pending" | "passed" | "failed"; link?: string; runId?: string }`
  - `interface PrRef { number: number; url: string }`
  - `interface PrState extends PrRef { state: "open" | "merged" | "closed"; draft: boolean; headSha: string; conflict: boolean; reviewRequired: boolean; requiredPending: boolean; autoSet: boolean; checks: Check[] }`
  - `type Gate = "merged" | "blocked" | "conflict" | "checks-failed" | "awaiting-review" | "pending" | "merge"`
  - `gate(s: PrState): Gate` — first match wins: merged → closed (`blocked`) → draft (`blocked`) → conflict → any check failed → review required → any check pending or `requiredPending` → `merge`.
  - `type Runner = (cmd: string, args: string[], cwd: string) => { status: number; stdout: string; stderr: string }`
  - `interface HostAdapter { name: HostName; ensureCli(): string | null; findPr(branch: string): (PrRef & { merged: boolean }) | null; createPr(p: { base: string; head: string; title: string; body: string; method: Landing["mergeMethod"] }): PrRef; state(pr: PrRef): PrState; enableAuto(pr: PrRef, method: Landing["mergeMethod"]): void; disableAuto(pr: PrRef): void; merge(pr: PrRef, method: Landing["mergeMethod"], headSha: string): { ok: true } | { ok: false; headMoved: boolean; reason: string }; failureLog(check: Check): string | undefined; notes: string[] }`
  - `class HostError extends Error` — thrown by adapters on a CLI failure; message is the first stderr line.

- [x] **Step 1: Write the failing tests**

```ts
test("parseLanding defaults when the section is missing", () => {
  expect(parseLanding("# PM configuration\n")).toEqual({ host: "auto", merge: "manual", mergeMethod: "squash", fixAttempts: 2, checkTimeoutMinutes: 30 });
});
test("parseLanding reads every key", () => {
  const text = "## Landing\n\n- Host: azure-devops\n- Merge: auto\n- Merge method: rebase\n- Fix attempts: 0\n- Check timeout: 5 minutes\n";
  expect(parseLanding(text)).toEqual({ host: "azure-devops", merge: "auto", mergeMethod: "rebase", fixAttempts: 0, checkTimeoutMinutes: 5 });
});
test("parseLanding rejects an invalid value", () => {
  expect(() => parseLanding("## Landing\n\n- Merge: sometimes\n")).toThrow(/Merge/);
});
test.each([
  ["git@github.com:o/r.git", "github"], ["https://github.com/o/r", "github"],
  ["git@ssh.dev.azure.com:v3/org/proj/repo", "azure-devops"],
  ["https://org@dev.azure.com/org/proj/_git/repo", "azure-devops"],
  ["https://org.visualstudio.com/proj/_git/repo", "azure-devops"],
  ["/tmp/remote.git", null], ["https://gitlab.com/o/r.git", null],
])("detectHost(%s)", (url, host) => expect(detectHost(url)).toBe(host));
test("gate: a failed optional check blocks the merge", () => {
  expect(gate(pr({ checks: [{ name: "lint", state: "failed" }] }))).toBe("checks-failed");
});
test("gate: a pending optional check blocks the merge", () => {
  expect(gate(pr({ checks: [{ name: "docs", state: "pending" }] }))).toBe("pending");
});
test("gate order: merged, draft, conflict, failed, review, pending, merge", () => {
  expect(gate(pr({ state: "merged", draft: true }))).toBe("merged");
  expect(gate(pr({ draft: true, conflict: true }))).toBe("blocked");
  expect(gate(pr({ conflict: true, reviewRequired: true }))).toBe("conflict");
  expect(gate(pr({ reviewRequired: true, checks: [{ name: "ci", state: "failed" }] }))).toBe("checks-failed");
  expect(gate(pr({ reviewRequired: true, requiredPending: true }))).toBe("awaiting-review");
  expect(gate(pr({ requiredPending: true }))).toBe("pending");
  expect(gate(pr({ checks: [{ name: "ci", state: "passed" }] }))).toBe("merge");
});
```

`pr(overrides)` builds an open, non-draft, mergeable `PrState` with no checks.

- [x] **Step 2: Run the tests to verify they fail**

Run: `bun test skills/pm-ship/scripts/landing.test.ts`
Expected: FAIL, `landing.ts` does not exist.

- [x] **Step 3: Implement `landing.ts`** with the Interfaces above. `detectHost`: match `github.com`; `dev.azure.com`, `ssh.dev.azure.com`, or a `*.visualstudio.com` host; else `null`.

- [x] **Step 4: Run the tests to verify they pass**

Run: `bun test skills/pm-ship/scripts/landing.test.ts`
Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add skills/pm-ship/scripts/landing.ts skills/pm-ship/scripts/landing.test.ts
git commit -m "feat(pm-ship): landing config, host detection, and merge gate (R-066)"
```

### Task 2: GitHub adapter

**Files:**

- Create: `skills/pm-ship/scripts/github.ts`
- Test: `skills/pm-ship/scripts/github.test.ts`
- Create: `skills/pm-ship/scripts/fake-runner.ts` (test helper, also used by Tasks 3 and 4)

**Interfaces:**

- Consumes: `HostAdapter`, `PrState`, `Check`, `Runner`, `HostError` from Task 1.
- Produces: `githubAdapter(run: Runner, cwd: string): HostAdapter`; `fakeRunner(script: Array<{ match: (cmd: string, args: string[]) => boolean; out?: string; err?: string; status?: number; then?: () => void }>): Runner & { calls: string[][] }` — answers each call with the first unused matching entry and records `[cmd, ...args]`; an unmatched call returns status 127.

Command contract (ADR-027):

- `ensureCli`: `gh --version`, then `gh auth status`; returns `"gh is not installed"` or `"gh is not signed in"`, else `null`.
- `findPr`: `gh pr list --head <branch> --state all --limit 5 --json number,url,state`; prefer `OPEN`, then `MERGED`.
- `createPr`: `gh pr create --base <base> --head <head> --title <title> --body-file <tmp file>`; the number comes from the URL on stdout (`/pull/(\d+)`).
- `state`: `gh pr view <n> --json state,url,isDraft,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,headRefOid,autoMergeRequest`. `CheckRun`: `status` not `COMPLETED` → pending; conclusion `SUCCESS`, `NEUTRAL`, `SKIPPED` → passed; any other → failed. `StatusContext`: `PENDING`, `EXPECTED` → pending; `SUCCESS` → passed; else failed. `runId` from `/actions/runs/(\d+)` in the details URL. `requiredPending` = `mergeStateStatus === "BLOCKED"`; `conflict` = `mergeable === "CONFLICTING"` or `mergeStateStatus === "BEHIND"`; `reviewRequired` = `reviewDecision` `REVIEW_REQUIRED` or `CHANGES_REQUESTED`; `autoSet` = `autoMergeRequest !== null`.
- `enableAuto`: `gh pr merge <n> --auto --<method>`. `disableAuto`: `gh pr merge <n> --disable-auto`.
- `merge`: `gh pr merge <n> --<method> --match-head-commit <sha>`; a refusal whose stderr mentions the head (`head`/`HEAD`) is `{ ok: false, headMoved: true }`. Never `--delete-branch` (it switches branches locally); Task 4 deletes the remote branch.
- `failureLog`: `gh run view <runId> --log-failed`, last 100 lines; `undefined` without a `runId`.

- [x] **Step 1: Write the failing tests** (`github.test.ts`), one per contract line, each asserting the exact argv in `calls` and the mapped result:
  - `state maps a CheckRun in progress to pending and BLOCKED to requiredPending`
  - `state maps FAILURE, CANCELLED, TIMED_OUT, ACTION_REQUIRED to failed and reads runId`
  - `state maps a StatusContext ERROR to failed`
  - `findPr prefers an open PR, then a merged one`
  - `createPr passes the body through a file and returns the number from the URL`
  - `merge pins the head and reports headMoved on a head refusal`
  - `ensureCli reports not signed in`
  - `a non-JSON error from gh pr view throws HostError with the first stderr line`

- [x] **Step 2: Run them to verify they fail**

Run: `bun test skills/pm-ship/scripts/github.test.ts`
Expected: FAIL, `github.ts` does not exist.

- [x] **Step 3: Implement `githubAdapter` and `fakeRunner`.** Write the body file with `mkdtempSync` and remove it in `finally`.

- [x] **Step 4: Run them to verify they pass**

Run: `bun test skills/pm-ship/scripts/github.test.ts`
Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add skills/pm-ship/scripts/github.ts skills/pm-ship/scripts/github.test.ts skills/pm-ship/scripts/fake-runner.ts
git commit -m "feat(pm-ship): GitHub adapter (R-066)"
```

### Task 3: Azure DevOps adapter

**Files:**

- Create: `skills/pm-ship/scripts/azure.ts`
- Test: `skills/pm-ship/scripts/azure.test.ts`

**Interfaces:**

- Consumes: Task 1 types; `fakeRunner` from Task 2.
- Produces: `azureAdapter(run: Runner, cwd: string): HostAdapter`.

Command contract (ADR-027); every call ends `-o json`:

- `ensureCli`: `az --version`, `az extension show --name azure-devops`, `az account show`; messages `"az is not installed"`, `"the azure-devops extension is not installed (az extension add --name azure-devops)"`, `"az is not signed in (az login)"`.
- `findPr`: `az repos pr list --source-branch <branch> --status all --top 5`; prefer `active`, then `completed`. URL: `<repository.webUrl>/pullrequest/<pullRequestId>`.
- `createPr`: `az repos pr create --source-branch <head> --target-branch <base> --title <title> --description <body> --delete-source-branch true --squash <true|false>` (`squash` only for `squash`).
- `state`: `az repos pr show --id <n>` (`status` `active`/`completed`/`abandoned` → open/merged/closed; `isDraft`; `mergeStatus === "conflicts"`; `lastMergeSourceCommit.commitId`; `autoCompleteSetBy` present → `autoSet`), `az repos pr policy list --id <n>`, and `az pipelines runs list --branch refs/pull/<n>/merge --top 20` plus `--branch refs/heads/<branch> --top 20`.
  - A blocking policy whose `configuration.type.displayName` is `Minimum number of reviewers` or `Required reviewers` and whose `status` is not `approved` → `reviewRequired`.
  - Every other policy evaluation with `status` `queued`/`running` → a pending check; `rejected` → failed; `approved` → passed; `notApplicable` → skipped. A blocking one `queued`/`running` → `requiredPending`.
  - A pipeline run whose `sourceVersion` or `triggerInfo["pr.sourceSha"]` equals the head: `status` not `completed` → pending; `result` `failed`/`canceled` → failed; else passed. Skip runs a build policy already reports (same build id).
- `enableAuto`: `az repos pr update --id <n> --auto-complete true --delete-source-branch true --squash <bool>`. `disableAuto`: `--auto-complete false`.
- `merge`: re-read the head first; a changed head is `{ ok: false, headMoved: true }`; else `az repos pr update --id <n> --status completed --delete-source-branch true --squash <bool>`.
- `rebase` maps to a merge commit and adds the note `Azure DevOps through az supports squash and merge; rebase lands as a merge commit.` to `notes`.
- `failureLog`: `undefined` (the check's `link` names the build).

- [x] **Step 1: Write the failing tests** (`azure.test.ts`), asserting argv and results:
  - `a reviewer policy not approved sets reviewRequired`
  - `a blocking build policy running sets requiredPending and a pending check`
  - `a pipeline run on the head that is not a policy counts: running is pending, failed is failed`
  - `a pipeline run for another commit is ignored`
  - `createPr deletes the source branch and squashes only for squash`
  - `rebase lands as a merge commit with a note`
  - `merge reports headMoved when the head changed`
  - `ensureCli names the missing extension`
  - `a non-JSON error from az throws HostError with the first stderr line`

- [x] **Step 2: Run them to verify they fail**

Run: `bun test skills/pm-ship/scripts/azure.test.ts`
Expected: FAIL, `azure.ts` does not exist.

- [x] **Step 3: Implement `azureAdapter`.**

- [x] **Step 4: Run them to verify they pass**

Run: `bun test skills/pm-ship/scripts/azure.test.ts`
Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add skills/pm-ship/scripts/azure.ts skills/pm-ship/scripts/azure.test.ts
git commit -m "feat(pm-ship): Azure DevOps adapter (R-066)"
```

### Task 4: `land`, cleanup, and the CLI

**Files:**

- Create: `skills/pm-ship/scripts/host.ts`
- Test: `skills/pm-ship/scripts/host.test.ts`
- Modify: `justfile:24` and `.github/workflows/ci.yml:36` (add `skills/pm-ship/` to the fast test list)

**Interfaces:**

- Consumes: Tasks 1 to 3; `pull`, `SyncOptions` from `skills/pm-session/references/pm-next/scripts/sync.ts` (import `../../pm-next/scripts/sync.ts`; installs keep skills side by side; ADR-004, ADR-019).
- Produces:
  - `interface LandOptions { root: string; pmRoot: string; waitMinutes?: number; intervalSeconds?: number; noMerge?: boolean }`
  - `interface LandResult { status: Status; url?: string; reason?: string; failures?: Array<Check & { log?: string }>; notes: string[] }`
  - `land(opts: LandOptions, run: Runner, adapterFor?: (host: HostName, run: Runner, cwd: string) => HostAdapter, sleep?: (ms: number) => void): LandResult`
  - CLI: `bun host.ts land|status --root <dir> --pm-root <dir> [--wait <minutes>] [--interval <seconds>] [--json]`; `status` is `land` with `noMerge: true` and no push, create, or auto call (read-only, for R-074). Prints `<status> <url|reason>` plus each note, or the `LandResult` as JSON; exits with `EXIT[status]`.

Steps of `land` (spec, Design, `host.ts`): guard (not the PM branch; a `LOG.md` `## Done` line with `Result: branch <branch>`; `git status --porcelain` empty), resolve host (`Landing.host`, else `detectHost` of the PM branch's remote URL), `ensureCli`, push (`git push -u <remote> <branch>` when no upstream or ahead), find or create the PR, `Merge: manual` → `opened`, auto (only when `requiredPending` and not `autoSet`), poll until a terminal gate or the wait runs out, merge on `merge` (keep polling on `headMoved`), cancel auto and return `checks-failed` when a check fails after auto was set, then cleanup.

- PR title: the first subject in `git log --reverse --format=%s <remote>/<PM branch>..HEAD` that does not start with `docs(pm)`, `docs(spec)`, or `docs(plan)`, with `(<ID>)` appended unless present; else `feat: <title> (<ID>)`; at most 120 characters (cut at a word, then append `(<ID>)`).
- PR body: the `## Done` line, the `Done when` bullets and `Spec`/`Plan` from `git show <close commit>^:<PM root>/NOW.md`, where the close commit is `git log -1 --format=%H -S"Result: branch <branch>" -- <PM root>/LOG.md`.
- Cleanup (spec step 7): `git fetch <remote> --prune`; main worktree = first `worktree` line of `git worktree list --porcelain`. From the main worktree: `git switch <PM branch>`, `pull({ root, pmRoot, pmBranch, remote })`, `git branch -D <branch>`. From a linked worktree: `pull` with `root: <main worktree>`, no switch or delete, note `Remove <path>: git worktree remove <path>, then git branch -D <branch>`. Either way, when `git ls-remote --heads <remote> <branch>` is not empty, `git push <remote> --delete <branch>`. A re-run that finds a merged PR goes straight to cleanup.

- [x] **Step 1: Write the failing tests** (`host.test.ts`). Each builds a temp repo: a bare `origin`, a clone with `planning/config.md` (`## Commits` `PM branch: main`, `## Landing` with `Host: github` or `azure-devops`), an item branch `feat/r-001-x` with a code commit `feat(x): add x` and a close commit adding `- 2026-12-18 R-001 X. Milestone: none. Owner: agent. Result: branch feat/r-001-x.` under `## Done` in `planning/LOG.md`. The fake runner's merge entry pushes the branch to `origin main` (`then`) to stand in for the host merge. `sleep` is a no-op and `intervalSeconds` 0. For each host:
  - `manual: pushes, creates the PR titled "feat(x): add x (R-001)", returns opened`
  - `auto allowed: requiredPending → enableAuto once; next poll merged → main switched, synced to origin/main, branch deleted; returns merged`
  - `watch: nothing required, all checks passed → merge with the head pinned; returns merged`
  - `awaiting-review: no merge call; exit 2`
  - `checks-failed: returns the failing check name and its log (GitHub)`
  - `optional check fails after auto set: disableAuto called; returns checks-failed`
  - `conflict: no merge call; returns conflict`
  - `headMoved on merge: polls again, then merges`
  - `rerun after opened: finds the open PR; no second create`
  - `rerun after merged: finds the merged PR; cleanup only`
  - `linked worktree: after merged, main worktree synced, no branch delete, note names the cleanup`
  - `guards: on main, no Done line, dirty worktree, gh missing → error and no push` (assert `git ls-remote` shows no branch)
  - `title falls back to feat: <title> (<ID>) when only docs commits exist, and caps at 120 characters`
  - `wait runs out with auto set → auto-set; without → pending`

- [x] **Step 2: Run them to verify they fail**

Run: `bun test skills/pm-ship/scripts/host.test.ts`
Expected: FAIL, `host.ts` does not exist.

- [x] **Step 3: Implement `land` and the CLI in `host.ts`.** Git runs through `spawnSync("git", …)`; host CLIs only through `run`. Catch `HostError` and `LandingError` into `error <message>`.

- [x] **Step 4: Run them to verify they pass, fast**

Run: `bun test skills/pm-ship/`
Expected: PASS, each file under 10 s.

- [x] **Step 5: Add `skills/pm-ship/` to the `test` recipe in `justfile` and the `Test scripts` step in `.github/workflows/ci.yml`**, then run `bun test scripts/workflows.test.ts`.
Expected: PASS.

- [x] **Step 6: Commit**

```bash
git add skills/pm-ship/scripts/host.ts skills/pm-ship/scripts/host.test.ts justfile .github/workflows/ci.yml
git commit -m "feat(pm-ship): land, cleanup, and CLI (R-066)"
```

### Task 5: `pm-ship` SKILL.md, rules, config template, and lint rule

**Files:**

- Create: `skills/pm-ship/SKILL.md`, `skills/pm-ship/scripts/skill.test.ts`
- Modify: `skills/pm-setup/references/workflow.md` (new rule 11; rule 6's state-changing list names it), `skills/pm-setup/references/commit.md` ("PM skills never push"; Completion rides the branch step 4), `skills/pm-setup/references/branch.md` (rule 5)
- Modify: `skills/pm-setup/references/pm-init/templates/config.md` (finish row, the paragraph under it, `## Landing`)
- Modify: `skills/pm-docs/references/pm-lint/scripts/rules.ts`, `skills/pm-docs/references/pm-lint/scripts/structure.ts` (`checkConfig`), `skills/pm-docs/references/pm-lint/references/rules.md`, `skills/pm-docs/references/pm-lint/scripts/lint.test.ts`

**Interfaces:**

- Consumes: the CLI from Task 4.
- Produces: the `pm-ship` skill (frontmatter `name: pm-ship`, a description naming push, open, monitor, auto-merge or auto-complete, merge, and sync on GitHub and Azure DevOps, used as the finish stage); lint rule `config/landing`.

- [x] **Step 1: Write the failing tests**
  - `skills/pm-ship/scripts/skill.test.ts` (like `skills/pm-session/references/pm-next/scripts/skill.test.ts`): `SKILL.md` runs `host.ts land --wait <Check timeout>`; on `checks-failed` it fixes in the item's scope, commits, re-checks every `Done when` line, and runs `land` again up to `Fix attempts`; when they run out or `Done when` fails it runs `pm-revise` (`fix-in-place`) (ADR-028); it never writes the PM root; on `merged` it names `pm-next` and never claims.
  - `lint.test.ts`: `config/landing` reports `Merge "sometimes"`, `Host "gitlab"`, `Merge method "fast"`, `Fix attempts "two"`, `Check timeout "soon"`; a config without `## Landing` reports no `config/landing` and no `config/optional-sections` finding for it.

- [x] **Step 2: Run them to verify they fail**

Run: `bun test skills/pm-ship/scripts/skill.test.ts skills/pm-docs/references/pm-lint/`
Expected: FAIL.

- [x] **Step 3: Write `skills/pm-ship/SKILL.md`** from the spec's `SKILL.md (land)` steps 1 to 5, with a Guard (rules 2 and 11: runs only as the finish stage, after `pm-checkpoint` `done`, in the owning session), an Output template (`## Landed` with Status, PR, Host, Fixes; `## Do this next`; `## Note`), and `auto` named as reserved for R-074. Keep it under 5,000 estimated tokens.

- [x] **Step 4: Rules text** (ADR-027, ADR-028, ADR-025: rule text goes in the file by when it is read):
  - `workflow.md`: add rule 11 with the spec's wording plus `git push <remote> --delete <item branch>` after the merge, and in rule 6's paragraph of state-changing commands add `` `pm-ship` runs the commands rule 11 grants. ``
  - `commit.md`: `PM skills never push.` becomes `PM skills never push;`pm-ship`(rule 11) pushes the item branch.`; Completion rides the branch step 4 gets the spec's wording.
  - `branch.md` rule 5: the spec's wording.

- [x] **Step 5: Config template**: finish row `| finish | \`pm-ship\` (\`land\`) | Pull request merged and \`main\` synced, with the completion record |`; the paragraph under the table:`The finish step includes the Completion record: run \`pm-checkpoint\` (\`done\`) at the end of \`execute\`, then \`pm-ship\` pushes the branch and opens the pull request. When the execute skill offers its own finish (for example \`superpowers:finishing-a-development-branch\`), run those two instead.`; add`## Landing` with the five defaults after `## Commits`.

- [x] **Step 6: Lint rule** `config/landing` (error): "When `config.md` has `## Landing`: `Host` is auto, github, or azure-devops; `Merge` is manual or auto; `Merge method` is squash, merge, or rebase; `Fix attempts` is a whole number; `Check timeout` is `<n> minutes`." in `rules.ts`, `references/rules.md`, and `checkConfig`.

- [x] **Step 7: Run the tests to verify they pass**

Run: `bun test skills/pm-ship/ skills/pm-docs/references/pm-lint/`
Expected: PASS.

- [x] **Step 8: Commit**

```bash
git add skills/pm-ship skills/pm-setup/references skills/pm-setup/references/pm-init/templates/config.md skills/pm-docs/references/pm-lint
git commit -m "feat(pm-ship): land skill, rule 11, landing config and lint (R-066)"
```

### Task 6: Tables, rules bump, install here, budgets, and verify

**Files:**

- Modify: `README.md` (skills table row; the lifecycle sentence at line 66 names `pm-ship` for the finish), `skills/pm-setup/references/AGENTS-section.md` (row), `skills/pm-setup/SKILL.md` (inventory list at line 69 and the `- Skills: <n> of <N>` count lines), `skills/pm-help/SKILL.md` (skill guide row `| \`pm-ship\` | … |`)
- Modify: `skills/pm-setup/references/upgrade.md` (`Version 24` note), `package.json` and markers (through `just bump premajor`)
- Modify: `AGENTS.md`, `planning/config.md` (through `pm-setup`); `planning/config.md` finish row and `## Landing` with `Merge: auto` (spec, Files table)
- Modify, only if over budget: `scripts/performance.test.ts` caps and the `## Performance` lines in `skills/pm-setup/references/AGENTS-section.md`, with the measured number in the `Version 24` note (ADR-008, ADR-023)

**Interfaces:**

- Consumes: Tasks 1 to 5.

- [x] **Step 1: Add the four table entries.** AGENTS-section row: `| \`pm-ship\` | Push, open, monitor, and merge the item's pull request, then sync \`main\` | The finish stage (Handoffs), after \`pm-checkpoint\` \`done\` |`. Run`just validate`.
Expected: no`pm-ship` table errors (the version check fails until Step 2).

- [x] **Step 2: Bump the rules.** Run `just bump premajor`.
Expected: `package.json` `24.0.0-pre.1`; `version=24` in `AGENTS-section.md`; `Rules version: 24` in the `pm-init` template.

- [x] **Step 3: Write the `Version 24` note** in `upgrade.md`: pm-ship and its `land` mode; rule 11; ADR-028's change to Completion rides the branch step 4; `## Landing` (optional, defaults, `Merge: manual`); "to use it, set the Handoffs `finish` row to `pm-ship` (`land`) and sign in to `gh` or `az`"; the budget numbers if Step 6 raises them.

- [x] **Step 4: Install here.** Run `just setup-skills`, then run the `pm-setup` skill (upgrade to 24). Then edit `planning/config.md`: the finish row as in the template, and `## Landing` with `Host: auto`, `Merge: auto`, `Merge method: squash`, `Fix attempts: 2`, `Check timeout: 30 minutes`; commit it as a PM commit `docs(pm): land R-066 and later items with pm-ship` (lint and export per commit.md).
Expected: `bun skills/pm-docs/references/pm-lint/scripts/lint.ts check` clean; `AGENTS.md` section shows `version=24` and the `pm-ship` row.

- [x] **Step 5: Measure.** Run `just perf` and `bun test scripts/performance.test.ts`.
Expected: `always` ≤ 2,600 here, installed ≤ 2,100, and the finish handoff line names `pm-ship`.

- [x] **Step 6: Only if Step 5 fails a budget:** first shorten other managed-section rows without losing meaning; if still over, raise the failing cap in `scripts/performance.test.ts` and `## Performance` to the measured number and record it with the reason in the `Version 24` note. Re-run Step 5.
Expected: PASS.

- [x] **Step 7: Verify everything fast.** Run `just verify`.
Expected: PASS in under 30 s.

- [x] **Step 8: Commit**

```bash
git add README.md skills/pm-setup skills/pm-help skills/pm-setup/references/pm-init package.json AGENTS.md scripts
git commit -m "feat(pm-setup): rules 24, list pm-ship (R-066)"
```

- [x] **Step 9: Check every `Done when` line in `planning/NOW.md` against the evidence above** (test output, file paths, `just verify`), then run `pm-checkpoint` (`done`).
