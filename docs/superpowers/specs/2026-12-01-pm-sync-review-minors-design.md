# R-051 PM sync review minors: design

- Item: R-051 PM sync review minors (serves V2)
- Branch: `feat/r-051-pm-sync-review-minors`
- ADRs: follows ADR-004 The PM branch never keeps delivered commits; writes ADR-019 PM sync refreshes the export from a scratch copy
- Size: a small change

## Intent

Close the five minors deferred from the R-044 final review, so PM sync
reports what it did, works with any remote name and line-ending setting,
never leaves a stale export, and no PM commit is silently lost from a
pull request. Each finding is fixed or has a one-line won't-fix reason
below.

## Findings and decisions

1. **`release` on a PM branch that is only behind** (ahead 0, behind N):
   fast-forward it as today, but return `action: "fast-forward"`,
   `moved: N`, and `<PM branch> fast-forwarded <N> commits to
   <remote>/<PM branch>.` "Moved 0 PM commits" is never printed.
2. **Commit policy and the stale export.**
   - (a) **Won't fix:** the carry re-lands commits already made under the
     `PM state commit` policy; under `never` no skill makes PM commits, so
     there is nothing to carry.
   - (b) **Fix (user's choice, ADR-019):** when the PM branch is not
     checked out in any worktree, `pull` refreshes the export from a
     scratch copy. It writes the carry tree's PM root to a temp folder
     (`git ls-tree -r` and `git cat-file`; not a worktree), runs
     `pm-export` `write` there with `GIT_DIR` set to the repository's
     common git dir and new `--branch <PM branch> --head <carry sha>`
     flags, stores the two derived files with `git hash-object -w`, puts
     them in a scratch index, and builds the carry with `commit-tree` from
     that tree. The message drops `; run pm-export on <PM branch>` when
     the refresh succeeds; on failure it keeps it (best effort, as today).
3. **Tests** in `skills/pm-session/references/pm-next/scripts/sync.test.ts`: `release` run from
   a detached HEAD at the item commit; `pull` (repair and carry) in a clone
   with `core.autocrlf=true`; the scratch-copy refresh (2b); the
   fast-forward message (1).
4. **Remote names and remote-only PM branches.**
   - `options()` reads the remote from `git config branch.<PM
     branch>.remote` instead of splitting the upstream at the first `/`.
     Test: a remote named `team/fork`.
   - When the local PM branch does not exist, `release` and `pull` return
     `action: "none"` with `No local <PM branch>; nothing to sync.`
     instead of throwing from `rev-list`. Test included.
5. **PM commits on a pending pull request after its last push (user's
   choice: warn at commit and at resume).** No skill pushes.
   - Committing PM state (managed section, `skills/pm-setup/references/AGENTS-section.md`):
     a PM commit on a **Pending pull request** adds the Note `Push
     <branch>: this PM commit is not in the pull request yet.`
   - `pm-resume` and `pm-rejoin` (`locate`): when the current branch is a
     Pending pull request and `git rev-list --count @{upstream}..HEAD` is
     not 0, report `<branch> has <n> commits not in its pull request.
     Push it before it merges.`
   - The rules text changes, so the installed copy in `AGENTS.md` is
     refreshed; `main` is on the unreleased 21 prerelease line, so
     `just bump prerelease` covers it (no new upgrade-notes line needed
     beyond one sentence under Version 21).

## Approaches

- 2b: **scratch copy** (chosen) against **won't fix** (keep the warning;
  the next PM commit refreshes the export). Chosen so a carry never leaves
  the export behind the Markdown it changed.
- 5: **warn at commit and at resume** (chosen), **warn at commit only**
  (a missed Note never resurfaces), or **won't fix**. Pushing from a skill
  was not offered: PM skills never push.

## Constraints

- PM sync keeps ADR-004's guarantees: nothing moves on a conflict, no
  stash, rebase, merge, push, or `--hard`. ADR-019 adds `hash-object -w`
  (object database only) to its allowed commands; update Non-interruption
  rule 6 and the `sync.ts` header together.
- Docs site: nothing to surface. No PM file, field, or format changes;
  the new output is session text.
- `pm-help` row unchanged (no new skill or setting).

## Left to the builder

- The exact scratch-copy helper shape and how the export flags are parsed.
- Whether the fast-forward message reuses `pull`'s wording.
