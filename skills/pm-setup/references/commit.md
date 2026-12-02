# Commit rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step commits PM state.

## Committing PM state (mandatory)

PM files are the memory, so they are committed as part of the work. No
skill leaves them loose in the working tree for the user to find, add, and
commit later. A commit made this way is a **PM commit**.

1. **Read the policy** from the `Commits` section of `<PM root>/config.md`:
   `PM state commit: always | ask | never`, `PM branch: <branch>`, and
   `Export on commit: always | if present | never`. A missing section
   (installs before version 5) means `ask`, with the main worktree's
   current branch as the PM branch. A missing `Export on commit` (installs
   before version 14) means `if present`. The policy is the user's standing
   answer: on `always`, never ask whether to commit.
2. **Check the changes** in the **commit worktree**: the main worktree, or
   the worktree that holds the item's branch for a Completion record.
   **Uncommitted PM state** (`<pm-setup skill>/references/git.md`). No output means there is
   nothing to commit; say nothing about commits. Otherwise continue.
3. **Choose the branch.** The commit target is the item's session branch
   when an item is active and that branch is checked out, including a
   Completion record written in another worktree; otherwise it is the PM
   branch. Run `git -C "<commit worktree>" branch --show-current`. If it is
   empty (detached HEAD) or is not the expected branch, ask one choice
   question: `The worktree is on <branch>. How should the PM state be
   committed?` with the options `Switch to <PM branch> and commit
   (recommended)`, `Commit on <branch>`, and `Leave it uncommitted`. Offer
   the switch only when every changed path in that worktree is inside the
   PM root; otherwise omit that option and say which path blocks it. The
   switch runs **Pull latest** after it, and the worktree stays on the PM
   branch. When `<branch>` is a **Pending pull request**, or the user asked
   to stay on it (`<pm-setup skill>/references/branch.md`: Feature branches), put `Commit on <branch>
   (recommended)` first and drop `(recommended)` from the switch. Never
   open a pull request whose only change is PM state.
4. **Stop, print, and commit nothing** when the commit worktree has a merge,
   rebase, cherry-pick, revert, or bisect in progress, or when the commit
   fails. Show the git output, put the two commands from step 7 in a
   `Note`, and finish the skill's own output. Repair a failed pre-commit
   hook only when the repair is inside the PM root, then retry once. Never
   retry with `--no-verify`, and never `stash` or `reset` to force a
   commit.
5. **Ask, unless the policy says otherwise.** On `ask`, ask one choice
   question: `Commit the <n> changed PM files?` with the options `Commit
   them (recommended)` and `Leave them uncommitted`; the free-text entry is
   the commit message. On `always`, commit without asking. On `never`, put
   the commands in a `Note` and run nothing.
6. **Lint, then refresh the export**, after the last PM file is written and
   before the commands in step 7, or before the `Note` on `never`. Skip
   both when the user chose `Leave them uncommitted` or `Leave it
   uncommitted`.
   - **Lint** (**PM file format**). When Bun and `pm-lint` are installed,
     run `bun <pm-lint skill>/scripts/lint.ts fix <changed PM paths> --root
     "<commit worktree>"`, which fixes layout only and then checks. Correct
     each remaining error in content this run wrote, and run it again. An
     error in a file this run did not write goes in the `Note` as `Lint:
     <n> errors (<file>:<line> <rule>)` for the skill that owns it. When a
     pre-commit hook runs `pm-lint` and the commit then fails, step 4
     applies. Without Bun or `pm-lint`, add `PM files not linted: <Bun |
     pm-lint> is not installed.` to the `Note`.
   - **Refresh the export.** It runs when `Export on commit` is `always`, or
     `if present` and `<PM root>/planning.json` exists in the commit
     worktree, and the changed paths include a PM file other than the
     **Export file** and **Export schema**. Run `pm-export` (`write`) steps
     1 to 5 in the commit worktree, without its commit or output; reading
     every PM file is that step's scope. If its verify fails, leave the
     **Export file** as it was, add `Export not refreshed: <first failure>`
     to the `Note`, and commit the rest.
7. **Run these two commands, in this order:**

   ```bash
   git -C "<commit worktree>" add -A -- "<PM root>"
   git -C "<commit worktree>" commit -m "<message>" -- "<PM root>"
   ```

   The pathspec keeps another session's staged work out of the commit. Then
   rerun the check from step 2 and confirm it prints nothing.

8. **Message:** `docs(pm): <verb> <what changed>`, at most 72 characters,
   for example `docs(pm): close R-007 tenant billing` or `docs(pm): pause
   R-007 at execute`. Use the repository's own commit convention instead
   when its agent instructions or contributing guide states one.

Rules:

- One commit per skill run, after the last PM file is written, and none at
  all for a skill that wrote nothing.
- Leftovers are swept in: PM files left uncommitted by an earlier session
  belong in this commit. When `NOW.md` belongs to another session
  (Non-interruption rule 7), commit only the paths this run changed.
- Commit the PM root only. Source code, specs, plans, and agent instruction
  files are never included, even when the same work changed them.
- `pm-park` never commits, `pm-risk` never commits in capture mode, and
  `pm-adr` never commits during a workflow: they run mid-workflow and must
  return in one line. Their inbox files, risks, and ADRs are linted and
  committed by the next skill that commits, usually `pm-checkpoint`.
- The **Export file** and its **Export schema** are ordinary PM files
  inside the PM root, so the same commit covers them. `pm-export` is the
  only skill that writes them, including the refresh in step 6, so a PM
  commit never leaves the export behind the Markdown it changed.
- A PM commit never pushes, tags, merges, rebases, or creates or deletes
  branches.
- Report the result as one `Note` line: `<short sha> <subject>`, `PM state
  unchanged`, or `PM state left uncommitted: <n> files`.
- On a **Pending pull request**, add the Note `Push <branch>: this PM
  commit is not in the pull request yet.` A pull request that merges
  without that push never delivers the commit. PM skills never push.

### Completion rides the branch

A **Completion record** is committed on the branch that delivers the item,
inside the item's pull request, before CI runs. It is never committed to
the PM branch after the merge, and it never gets a pull request of its own.

The finish order is fixed:

1. Every plan checkbox is checked and the `Done when` checks pass on the
   branch.
2. `pm-checkpoint` (`done`) writes the Completion record and commits it
   with `docs(pm): close <ID> <slug>` on the item's session branch.
3. The workflow's finish step pushes that branch and opens the pull
   request, so the record is part of it from the first CI run.
4. If CI fails, the completion is unmerged and reversible: `pm-revise`
   (`fix-in-place`) removes the `## Done` line and restores `NOW.md`, the
   fix is applied, and steps 1 to 3 re-run on the same pull request. Never
   open a new one.
5. While the pull request is pending, the session stays on the item's
   branch (`<pm-setup skill>/references/branch.md`: Feature branches, rule 5).
6. The merge carries the record to the PM branch.

The commit worktree:

- The record starts from the **PM base** (`<pm-setup skill>/references/sync.md`), so it
  fetches first. When the item's branch is the PM branch, write the record
  in place. Otherwise (the normal case) read `LOG.md`, `NOW.md`,
  `ROADMAP.md`, `STRATEGY.md`, `ENGINEERING.md`, and the brief from the
  **PM base** (`git show <PM base>:<PM root>/<file>`), apply the record to
  those contents, then write and commit them in the worktree that holds the
  item's branch. This keeps the commit from reverting PM state the PM
  branch gained after the branch was cut.
- Stop when the PM branch and its remote have diverged, or when either
  worktree has an uncommitted PM path other than a capture: the record must
  start from committed state. A capture (an uncommitted inbox file,
  decisions-folder file, or `RISKS.md`) never stops it: in the item's
  worktree it is swept into the record's commit, and in the main worktree,
  when that is another worktree, it is named in a `Note` for the next PM
  commit there.
- A completion that did not ride its branch is **Merged-unclosed**:
  `pm-rejoin` closes it on the PM branch, with a `Note` that the next
  branch carries it when the PM branch is protected. Never a pull request
  of its own.
