# Git and commit rules

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

## Shared definitions

- **Main worktree:** the first path in `git worktree list`. PM root paths
  are resolved inside it, and it holds the PM state when idle. A
  **Completion record** may instead be written in the worktree that holds
  the item's branch (`<pm-setup skill>/references/commit.md`: Completion rides the branch). Quote the
  path in commands, because it may contain spaces.
- **PM branch:** the branch named by `PM branch` in `<PM root>/config.md`.
  It is where PM state lands, normally the repository's default branch:
  by merging an item's branch, or by a PM commit when no item branch
  applies. Installs without the setting use the main worktree's current
  branch.
- **Item branch:** the branch named by the `Branch name pattern` in
  `<PM root>/config.md` for the item's ID and slug (for example
  `feat/r-007-tenant-billing`). It is where the item's work happens
  (`<pm-setup skill>/references/branch.md`: Feature branches).
- **Uncommitted PM state:** the paths printed by
  `git -C <worktree> status --porcelain -- <PM root>`, with the main
  worktree as the default `worktree`.

## PM git commands (mandatory)

Non-interruption rule 6 in the managed section limits what PM state skills
do with git. The only state-changing git commands a skill runs are the `add` and
`commit` of one PM commit (Committing PM state), and the
`fetch`, `pull --ff-only`, `switch`, and `switch -c` of a branch move
(Feature branches). **PM sync** may also run `merge --ff-only`,
`branch -f`, `reset --keep`, `reset --soft`, `commit-tree`, and
`hash-object -w` on the PM branch, and `config` for its merge driver;
nothing else runs them.
