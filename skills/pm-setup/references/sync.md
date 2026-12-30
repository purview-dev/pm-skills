# PM sync rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step fetches, pulls, releases, or checks the PM branch against its remote.

## Shared definitions

- **Remote:** the remote the PM branch tracks
  (`git rev-parse --abbrev-ref <PM branch>@{upstream}`), else `origin`
  when it exists. A repository with no remote skips every fetch and pull,
  and uses the local PM branch wherever these rules say
  `<remote>/<PM branch>`.
- **Pull latest:** `git -C "<worktree>" fetch <remote> --prune`, then, when
  the checked-out branch has an upstream and is behind it,
  `git -C "<worktree>" pull --ff-only`. A pull that is not a fast-forward
  stops: print the git output and the branch's ahead and behind counts.
  Never merge, rebase, or stash to make it succeed. For the PM branch, run
  **PM sync** (`pull`) instead when Bun is installed.
- **PM sync:** `bun <pm-session skill>/references/pm-next/scripts/sync.ts <release | pull |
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
  the `planning.json` merge driver and installs a branch-conditional
  `pull.ff=only` guard, alongside `branch.<PM branch>.mergeOptions`, so a
  plain `git pull` on the PM branch fast-forwards or refuses even when
  ordinary pull defaults enable merging or rebasing. It checks effective
  configuration and refuses conflicting overrides without replacing an
  unrelated guard file. If the PM branch is not checked out and Git uses
  gitdir-conditional includes, verification stops rather than guessing.
  After a pull refusal, run `pull`. Without Bun,
  `pull --ff-only` stops on divergence as before.
- **PM base:** the latest committed PM branch, found after
  `git fetch <remote> --prune`: `<remote>/<PM branch>`, or the local PM
  branch when it is ahead of the remote (it holds PM commits not yet
  pushed). When the two have diverged, run **PM sync** (`pull`) first; stop
  and print both ahead and behind counts only when it stops. New branches
  and Completion records start from it.
- **Pending pull request:** a branch other than the PM branch that has an
  upstream and is not merged into `<remote>/<PM branch>`. The PM branch is
  never one, even when it holds PM commits not yet pushed. Its item waits for review; the session stays
  on it (`<pm-setup skill>/references/branch.md`: Feature branches).
- **Claimed on a branch:** an item that `NOW.md` holds active, or that
  `LOG.md` lists in `## Done`, on a local or remote branch whose name
  matches the `Branch name pattern` and that is not merged into
  `<remote>/<PM branch>`. Find the branches with
  `git branch -a --no-merged <remote>/<PM branch>`, then read each file
  with `git show <branch>:<PM root>/<file>`. The item is in progress or
  waiting for its pull request there, so it is not claimed again.
- **Merged-unclosed:** an item whose Session branch is merged into the PM
  branch while `NOW.md` still holds it active. It means the **Completion
  record** did not ride the branch. `pm-rejoin` finds and repairs it.
- **Drift:** the PM state disagrees with the work in progress. Either
  `NOW.md` is idle while the current branch matches the `Branch name
  pattern`, `NOW.md` names another `Session` while this branch is the
  item's own branch, or `NOW.md` is active for a **Merged-unclosed** item.
  A **Pending pull request** whose `## Done` line is written is not drift:
  the session waits on it (`<pm-setup skill>/references/branch.md`: Feature branches). `pm-rejoin` locates
  drift and repairs it.
