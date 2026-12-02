# Git and commit rules

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

## Shared definitions

- **Main worktree:** the first path in `git worktree list`. PM root paths
  are resolved inside it, and it holds the PM state when idle. A
  **Completion record** may instead be written in the worktree that holds
  the item's branch (`<pm-setup skill>/references/git.md`: Completion rides the branch). Quote the
  path in commands, because it may contain spaces.
- **PM branch:** the branch named by `PM branch` in `<PM root>/config.md`.
  It is where PM state lands, normally the repository's default branch:
  by merging an item's branch, or by a PM commit when no item branch
  applies. Installs without the setting use the main worktree's current
  branch.
- **Remote:** the remote the PM branch tracks
  (`git rev-parse --abbrev-ref <PM branch>@{upstream}`), else `origin`
  when it exists. A repository with no remote skips every fetch and pull,
  and uses the local PM branch wherever these rules say
  `<remote>/<PM branch>`.
- **Item branch:** the branch named by the `Branch name pattern` in
  `<PM root>/config.md` for the item's ID and slug (for example
  `feat/r-007-tenant-billing`). It is where the item's work happens
  (`<pm-setup skill>/references/git.md`: Feature branches).
- **Pull latest:** `git -C "<worktree>" fetch <remote> --prune`, then, when
  the checked-out branch has an upstream and is behind it,
  `git -C "<worktree>" pull --ff-only`. A pull that is not a fast-forward
  stops: print the git output and the branch's ahead and behind counts.
  Never merge, rebase, or stash to make it succeed. For the PM branch, run
  **PM sync** (`pull`) instead when Bun is installed.
- **PM sync:** `bun <pm-next skill>/scripts/sync.ts <release | pull |
  driver> --root "<worktree it runs in>" --pm-root <PM root>`, the one
  script that moves the PM branch, so it stays mergeable under every pull
  request merge method (merge commit, squash, rebase). `release` runs from
  the **Item branch** right after `pm-next` cuts it: the item branch now
  carries the PM branch's unpushed commits, so the PM branch moves back to
  `<remote>/<PM branch>` (with `reset --keep` in the worktree that has it
  checked out, when that is another one) and the pull after the merge is a
  fast-forward. `pull` fast-forwards the PM branch, or repairs a diverged
  one whose local-only commits touch only the PM root: a local commit
  whose change some remote commit already holds is delivered and dropped,
  so a later upstream edit or delete of that state stays; the rest become
  one `docs(pm): carry <n> PM commits onto <remote>/<PM branch>` commit,
  built with `commit-tree` (no commit hooks run; its changes passed them
  when first committed) with the export refreshed. A conflict, uncommitted
  PM changes, or a local change outside the PM root stop it before
  anything moves; it never drops an undelivered commit. `driver` registers
  the `planning.json` merge driver and sets
  `branch.<PM branch>.mergeOptions` to `--ff-only`, so a plain `git pull`
  on the PM branch fast-forwards or refuses and never makes a merge; after
  a refusal, run `pull`. Without Bun, `pull --ff-only` stops on divergence
  as before.
- **PM base:** the latest committed PM branch, found after
  `git fetch <remote> --prune`: `<remote>/<PM branch>`, or the local PM
  branch when it is ahead of the remote (it holds PM commits not yet
  pushed). When the two have diverged, run **PM sync** (`pull`) first; stop
  and print both ahead and behind counts only when it stops. New branches
  and Completion records start from it.
- **Pending pull request:** a branch other than the PM branch that has an
  upstream and is not merged into `<remote>/<PM branch>`. The PM branch is
  never one, even when it holds PM commits not yet pushed. Its item waits for review; the session stays
  on it (`<pm-setup skill>/references/git.md`: Feature branches).
- **Claimed on a branch:** an item that `NOW.md` holds active, or that
  `LOG.md` lists in `## Done`, on a local or remote branch whose name
  matches the `Branch name pattern` and that is not merged into
  `<remote>/<PM branch>`. Find the branches with
  `git branch -a --no-merged <remote>/<PM branch>`, then read each file
  with `git show <branch>:<PM root>/<file>`. The item is in progress or
  waiting for its pull request there, so it is not claimed again.
- **Uncommitted PM state:** the paths printed by
  `git -C <worktree> status --porcelain -- <PM root>`, with the main
  worktree as the default `worktree`.
- **Merged-unclosed:** an item whose Session branch is merged into the PM
  branch while `NOW.md` still holds it active. It means the **Completion
  record** did not ride the branch. `pm-rejoin` finds and repairs it.
- **Drift:** the PM state disagrees with the work in progress. Either
  `NOW.md` is idle while the current branch matches the `Branch name
  pattern`, `NOW.md` names another `Session` while this branch is the
  item's own branch, or `NOW.md` is active for a **Merged-unclosed** item.
  A **Pending pull request** whose `## Done` line is written is not drift:
  the session waits on it (`<pm-setup skill>/references/git.md`: Feature branches). `pm-rejoin` locates
  drift and repairs it.

## PM git commands (mandatory)

Non-interruption rule 6 in the managed section limits what PM state skills
do with git. The only state-changing git commands a skill runs are the `add` and
`commit` of one PM commit (Committing PM state), and the
`fetch`, `pull --ff-only`, `switch`, and `switch -c` of a branch move
(Feature branches). **PM sync** may also run `merge --ff-only`,
`branch -f`, `reset --keep`, `reset --soft`, `commit-tree`, and
`hash-object -w` on the PM branch, and `config` for its merge driver;
nothing else runs them.

## Feature branches (mandatory)

Item work happens on named feature branches, not on the PM branch, unless
the user asks to stay there (rule 2). The skills move the session to the
right branch; they do not leave it to the user to notice. PM edits made
while no item is active (`pm-item`, `pm-review`, `pm-strategy`) are not
item work: their PM commits land on the PM branch, or on the current
branch when it is a **Pending pull request** (`<pm-setup skill>/references/git.md`:
Committing PM state, step 3).

1. **Every item gets its own branch.** `pm-next` fetches, creates the
   **Item branch** from the **PM base** with
   `git switch -c <Item branch> <PM base>`, and claims the item on it. When
   the **Item branch** already exists, it switches to it and runs **Pull
   latest** instead. The claim, the checkpoints, and the Completion record
   all ride that branch. After the cut, **PM sync** (`release`) moves the
   PM branch back to its remote, so the PM branch never keeps commits the
   item branch carries, and the pull after the merge is a fast-forward
   whatever the merge method.
2. **Stay when the user says so.** When the user asks to stay on the
   current branch, no skill moves the session for the rest of that
   operation. `Session` records the current branch, and the output `Note`
   says `Stayed on <branch> at the user's request.`
3. **Interruptions stay on the current branch.** A request that interrupts
   the active item (update a package, fix a typo, answer a question, an
   emergency) is done on the branch that is checked out. No skill creates
   or switches a branch for it; `pm-checkpoint` (`push`) suspends the item
   on the same branch, and `pop` restores it there.
4. **Pull latest before every move.** Run **Pull latest** before creating
   a branch, after switching to an existing branch, and before a Completion
   record is built. A move needs a clean worktree outside the PM root: when
   another path is changed, ask one choice question: `<n> uncommitted files
   on <branch>. How should <operation> continue?` with the options `Stop so
   I can commit them (recommended)` and `Stay on <branch>`. Never stash,
   reset, or carry them across silently.
5. **Stay on a pending pull request.** After the finish step pushes the
   **Item branch**, it is a **Pending pull request**. Do not switch to the
   PM branch while it is pending, and never recommend it: the next
   `pm-next` creates its branch from the **PM base**, so no checkout of the
   PM branch is needed. Once the pull request has
   merged, a switch to the PM branch runs **Pull latest** first.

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
   to stay on it (`<pm-setup skill>/references/git.md`: Feature branches), put `Commit on <branch>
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
   branch (`<pm-setup skill>/references/git.md`: Feature branches, rule 5).
6. The merge carries the record to the PM branch.

The commit worktree:

- The record starts from the **PM base** (`<pm-setup skill>/references/git.md`), so it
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
