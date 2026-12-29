# R-051 PM sync review minors Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix four of the five R-044 review minors in PM sync (`skills/pm-session/references/pm-next/scripts/sync.ts`) and the lifecycle around it. Record a won't-fix reason for the fifth part (2a).

**Architecture:** The fixes in `sync.ts` (release message, remote and branch detection, scratch-copy export refresh) are tested in `sync.test.ts` against scratch git repositories. `export.ts write` gains `--branch` and `--head`, so sync can export outside a checkout. Finding 5 is a rules and skill-text change in the managed section, `pm-resume`, and `pm-rejoin`.

**Tech Stack:** Bun, TypeScript, `bun:test`, git 2.40 or later.

**Spec:** `docs/superpowers/specs/2026-12-01-pm-sync-review-minors-design.md`

## Global Constraints

- ADR-004 The PM branch never keeps delivered commits (accepted): nothing moves on a conflict. No stash, rebase, merge, push, or `--hard`. Never drop a commit.
- ADR-019 PM sync refreshes the export from a scratch copy (proposed): use a temp folder, not a worktree. `hash-object -w` is the only new git command. The refresh is best effort.
- `sync.ts` stays dependency-free: `node:` and `bun:` imports only.
- PM skills never push.
- `skills/pm-setup/references/AGENTS-section.md` and the section installed in `AGENTS.md` stay equal, apart from `version=` in the start marker.
- Principles: none (`planning/ENGINEERING.md` does not exist).

## Findings ledger

1. `release` on a fast-forward reports "Moved 0": fixed in Task 1.
2. (a) The carry ignores `PM state commit: ask | never`. **Won't fix:** the carry re-lands commits that were already made under that policy, and under `never` no skill makes PM commits, so there is nothing to carry. (b) A carry onto a PM branch that isn't checked out leaves the export stale: fixed in Tasks 4 and 5.
3. No detached HEAD or `core.autocrlf=true` tests: added in Tasks 1 and 3.
4. A remote name containing `/` is split wrongly, and a remote-only PM branch makes `rev-list` throw: fixed in Tasks 1 and 2.
5. PM commits on a pending pull request after its last push are lost if it merges without another push: warned about in Task 6.

## Review Focus

- `release` run from a detached HEAD at the item commit, with `pmBranch` given: it must still release (Task 1).
- `options()` on a detached HEAD with no `PM branch` in `config.md`: today `pmBranch` becomes `""`. It must refuse clearly (Task 2).
- The `core.autocrlf=true` clone holding the CRLF inbox file from `scratch()`: `pull` must not report uncommitted PM changes, and the carry must not rewrite line endings (Task 3).
- Export refresh failure in the scratch copy (minimal PM root, export throws): the carry must still land, with the `run pm-export` warning (Task 5).
- A remote named `team/fork`: both `release` and `pull` must resolve `team/fork/main` (Task 2).

---

### Task 1: `release` fast-forward and missing local PM branch (findings 1, 3, 4b)

**Files:**

- Modify: `skills/pm-session/references/pm-next/scripts/sync.ts` (`position()`, `release()`, `pull()`)
- Test: `skills/pm-session/references/pm-next/scripts/sync.test.ts` (`describe("release")`, `describe("pull")`)

**Interfaces:**

- Produces: `position(opts)` distinguishes "no remote" (unchanged message `no remote`) from "no local PM branch". Both `release` and `pull` then return `{ action: "none", moved: 0, message: "No local <pmBranch>; nothing to sync." }`.

- [x] **Step 1: Write the failing tests**
  - `it("fast-forwards a PM branch that is only behind")`: after `scratch()`, a second clone pushes one PM commit to `main`. In `work`, `git switch -c item` (from the stale `main`), then `release(opts)`. Expect `toMatchObject({ action: "fast-forward", moved: 1 })`, `message` equal to `main fast-forwarded 1 commits to origin/main.`, and `sha(work, "main") === sha(work, "origin/main")`.
  - `it("releases from a detached HEAD at the item commit")`: `idleThenItem(work)`, then `git switch --detach item`, then `release(opts)`. Expect `action: "released"` and `moved: 2`.
  - `it("reports a PM branch that exists only on the remote")`: `idleThenItem(work)`, then `git branch -D main` (HEAD is `item`). Expect both `release(opts)` and `pull(opts)` to equal `{ action: "none", moved: 0, message: "No local main; nothing to sync." }`, with no throw.
- [x] **Step 2: Run them and confirm they fail.** Run: `bun test skills/pm-session/references/pm-next/scripts/sync.test.ts`. Expected: the 3 new tests FAIL (`released` with moved 0, and a thrown `rev-list`). The detached HEAD test may already pass. Keep it as a regression test.
- [x] **Step 3: Implement.** Before `rev-list`, check `rev-parse -q --verify refs/heads/<pmBranch>`. In `release`, when `ahead === 0`, move the branch exactly as today, then return the fast-forward result.
- [x] **Step 4: Run them and confirm they pass.** Run: `bun test skills/pm-session/references/pm-next/scripts/sync.test.ts`. Expected: all PASS.
- [x] **Step 5: Commit.** `git commit -m "fix(pm-next): release reports a fast-forward and a missing local PM branch (R-051)"`

### Task 2: Remote and PM branch from git config (findings 4a, 3)

**Files:**

- Modify: `skills/pm-session/references/pm-next/scripts/sync.ts` (`options()`, exported as `parseOptions`)
- Test: `skills/pm-session/references/pm-next/scripts/sync.test.ts` (new `describe("options")`)

**Interfaces:**

- Produces: `export function parseOptions(argv: string[]): SyncOptions`. The CLI calls it. It throws `SyncError("No PM branch: set PM branch in <PM root>/config.md or pass --pm-branch.")` when it resolves an empty branch.

- [x] **Step 1: Write the failing tests**
  - `it("reads a remote name containing a slash from branch config")`: in `work`, `git remote rename origin team/fork`. Expect `parseOptions(["--root", work]).remote` to be `"team/fork"`. Then push one PM commit from a hub clone, and expect `pull(parseOptions(["--root", work]))` to have `action: "fast-forward"`.
  - `it("refuses an empty PM branch on a detached HEAD")`: overwrite `planning/config.md` without a `PM branch` line, then `git switch --detach`. Expect `parseOptions(["--root", work])` to throw `No PM branch`.
- [x] **Step 2: Run them and confirm they fail.** Run: `bun test skills/pm-session/references/pm-next/scripts/sync.test.ts -t options`. Expected: FAIL, because `parseOptions` is not exported.
- [x] **Step 3: Implement.** Take the remote from `git config --get branch.<pmBranch>.remote`, else `origin` when that remote exists, else `null`. Remove the split at `/`.
- [x] **Step 4: Run them and confirm they pass.** Same command. Expected: PASS.
- [x] **Step 5: Commit.** `git commit -m "fix(pm-next): read the PM remote from branch config (R-051)"`

### Task 3: `core.autocrlf=true` tests (finding 3)

**Files:**

- Test: `skills/pm-session/references/pm-next/scripts/sync.test.ts` (`scratch()` gains `{ autocrlf?: boolean }`; `clone()` honours it)

- [x] **Step 1: Write the tests.** `it.each(["repair", "carry"])("pulls with core.autocrlf=true: %s")`. Both cases run with `scratch({ autocrlf: true })`, so `work` and the hub clones set `core.autocrlf true`.
  - repair: `idleThenItem`, a squash `mergeUpstream` without `release`, then `pull`. Expect `action: "repaired"`, and `git status --porcelain` in `work` is empty.
  - carry: one local PM commit plus one upstream PM commit, then `pull`. Expect `action: "carried"`. Expect `git show main:planning/inbox/crlf.md` to equal the blob committed in `scratch()`: `git rev-parse main:planning/inbox/crlf.md` is unchanged.
- [x] **Step 2: Run them.** Run: `bun test skills/pm-session/references/pm-next/scripts/sync.test.ts -t autocrlf`. Expected: PASS. If one fails, fix `sync.ts` (likely in `withoutDerived` or the dirty check) with `superpowers:systematic-debugging` before you commit.
- [x] **Step 3: Commit.** `git commit -m "test(pm-next): pm sync under core.autocrlf=true (R-051)"`

### Task 4: `export.ts write --branch --head` (ADR-019)

**Files:**

- Modify: `skills/pm-docs/references/pm-export/scripts/export.ts` (`parseArgs` value flags, `write()`, `USAGE`), and the CLI line in `skills/pm-docs/references/pm-export/operation.md` if it lists the `write` flags
- Test: `skills/pm-docs/references/pm-export/scripts/export.test.ts`

**Interfaces:**

- Produces: `bun export.ts write --branch <name> --head <sha>` passes both to `build({ root, pmRoot, branch, head })`. Each flag is optional and independent, and an omitted flag behaves as today. With `--frozen`, the explicit flags win.

- [x] **Step 1: Write the failing test.** `it("write records --branch and --head")`: run `write` on the fixture with `--dry-run --branch main --head 0123abc`. Expect the printed document's `source.branch` to be `"main"` and `source.head` to be `"0123abc"`.
- [x] **Step 2: Run it and confirm it fails.** Run: `bun test skills/pm-docs/references/pm-export/scripts/export.test.ts -t "branch and --head"`. Expected: FAIL.
- [x] **Step 3: Implement.** Add `--branch` and `--head` to the value flags in `parseArgs`, and document both in `USAGE`.
- [x] **Step 4: Run it and confirm it passes.** Same command. Expected: PASS.
- [x] **Step 5: Commit.** `git commit -m "feat(pm-export): write takes --branch and --head (R-051)"`

### Task 5: Scratch-copy export refresh for a PM branch that isn't checked out (finding 2b, ADR-019)

**Files:**

- Modify: `skills/pm-session/references/pm-next/scripts/sync.ts` (`refreshExport`, the carry tail of `pull()`, the header comment's command list)
- Test: `skills/pm-session/references/pm-next/scripts/sync.test.ts`

**Interfaces:**

- Consumes: Task 4's `--branch` and `--head`.
- Produces: `function refreshFromTree(root: string, pmRoot: string, pmBranch: string, tip: string): string | null` returns a tree SHA, which is `tip`'s tree with the refreshed derived files, or `null` on any failure.

- [x] **Step 1: Write the failing tests**
  - `it("refreshes the export when main is not checked out")`: start from a PM root seeded with `scripts/__fixtures__/repo/planning/` (so `export.ts` succeeds). Add one local and one upstream PM commit, put `work` on another branch, then `pull`. Expect `action: "carried"` and a message without `run pm-export`. Expect `JSON.parse(git show main:planning/planning.json).source.branch` to be `"main"`, its `source.head` to match `/^[0-9a-f]{40}$/`, and the file to differ from the stale one carried in.
  - `it("keeps the warning when the scratch export fails")`: run the same carry on the minimal `scratch()` PM root, whose `planning.json` the exporter cannot rebuild, or with `NOW.md` deleted. Expect `action: "carried"`, a message containing `; run pm-export on main`, and `main` holding the carried change.
- [x] **Step 2: Run them and confirm they fail.** Run: `bun test skills/pm-session/references/pm-next/scripts/sync.test.ts -t "not checked out|scratch export"`. Expected: the first FAILS (the export is stale), and the second PASSES today.
- [x] **Step 3: Implement `refreshFromTree`.**
  1. Write every `ls-tree -r --name-only <tip> -- <pm>/` file to `mkdtemp`/`<pm>/` with `git cat-file blob <tip>:<path>`, as bytes.
  2. Spawn `bun export.ts write --root <temp> --pm-root <pmRoot> --branch <pmBranch> --head <tip>`, with env `GIT_DIR=<git rev-parse --path-format=absolute --git-common-dir>`.
  3. Store the two derived files with `git hash-object -w`.
  4. Build a tree with `read-tree <tip>` and `update-index --cacheinfo` on a scratch index, as `withoutDerived` does, then `write-tree`.
  5. Always remove the temp folder.

  In `pull`, when there is no `worktree`, use that tree for `commit-tree … -p <remoteRef>`, then `branch -f`. Add `hash-object -w` to the header's command list.
- [x] **Step 4: Run them and confirm they pass.** Run: `bun test skills/pm-session/references/pm-next/scripts/sync.test.ts`. Expected: all PASS.
- [x] **Step 5: Commit.** `git commit -m "fix(pm-next): carry refreshes the export when main is not checked out (R-051)"`

### Task 6: Pending pull request warnings, rules text, and version (finding 5, ADR-019)

**Files:**

- Modify: `skills/pm-setup/references/AGENTS-section.md`, `AGENTS.md` (the installed section), `skills/pm-session/references/pm-resume/operation.md` (step 4), `skills/pm-session/references/pm-rejoin/operation.md` (locate step 1, and the `## Where you are` Note), `package.json` (through `just bump prerelease`)

- [x] **Step 1: Edit the managed section** in `AGENTS-section.md`:
  - Non-interruption rule 6, the **PM sync** command list: add `hash-object -w` after `commit-tree`.
  - Committing PM state, the rules list, after "Report the result as one `Note` line": add a bullet: on a **Pending pull request**, add the Note `Push <branch>: this PM commit is not in the pull request yet.`, and say PM skills never push.
  - Upgrade notes: add one sentence to the end of the last Version 21 paragraph: `Version 21 also warns when a PM commit lands on a pending pull request's branch after its push, and PM sync refreshes the export of a PM branch that is not checked out (ADR-019). No setting is added.`
- [x] **Step 2: pm-resume step 4.** Add: when the current branch is a **Pending pull request** and `git rev-list --count @{upstream}..HEAD` is not 0, add the Note `<branch> has <n> commits not in its pull request. Push it before it merges.`
- [x] **Step 3: pm-rejoin locate step 1.** In the **Pending pull request** bullet, add the same count and the same Note in `## Where you are`.
- [x] **Step 4: Install the section.** Replace the text between the markers in `AGENTS.md` with the reference minus `version=21` in its start marker.
- [x] **Step 5: Bump.** Run: `just bump prerelease`. Expected: `package.json` is `21.0.0-pre.20`.
- [x] **Step 6: Verify.** Run: `just validate`, then `just lint-check`, then `just version-check`. Expected: each exits 0. `just lint-check` includes `just test` and `just pm-lint`.
- [x] **Step 7: Commit.** `git commit -m "feat(pm-skills): warn about unpushed PM commits on a pending pull request (R-051)"`

### Final verification

- [x] Run `just test`. Expected: exit 0, with the new `sync.test.ts` and `export.test.ts` tests listed as passing.
- [x] Check the `Done when` line by line: each finding has a fix or a reason in the ledger above, and `sync.test.ts` has the detached HEAD, `core.autocrlf=true`, and `team/fork` tests.
