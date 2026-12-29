# pm-worktree operation

**Outcome:** Verify actual Git worktree/branch state after the requested operation, or report the observed listing; no removal without authorisation.

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Modes: **inspect** (read-only), **prepare**, **cleanup** (explicit approval
for exact branch and path). Separate from PM-root ownership; read
`<pm-setup skill>/references/branch.md` and git.md. Never move a live claim
or create a roadmap item implicitly.

1. Inventory git worktree list --porcelain, current branch, clean/dirty
   state, branch claims, upstream/base, path and relevant user changes.
   Refuse destructive use of another session's worktree. No worktrees for
   simple work unless useful/requested.
2. For prepare, propose exact base commit, new or existing branch and
   isolated path outside the main checkout. Confirm branch is not checked
   out and target directory does not exist. Obtain approval for creation;
   use git worktree add with explicit branch/base; never force.
3. Inspect project setup instructions, install dependencies only within
   approved scope and run relevant baseline checks before implementation.
   Report existing failures separately. Never run untrusted setup blindly.
   Keep PM state in the main worktree; only the owning branch receives a
   completion record. Do not edit another session's claims.
4. For cleanup locate the exact path from inventory; verify no active
   claim, no dirty/untracked files, and no unique unmerged/unsaved work.
   Check ancestry and PR state (squash merges need actual host evidence).
   Ask approval for removal and separately for branch deletion if desired.
   Use git worktree remove without force; never delete raw directories or
   prune unrelated metadata. Keep uncertain branches and report why.
5. Return exact branch/path, base, clean baseline or blockers and next
   action. For pending PRs preserve the branch until pm-ship syncs it.
