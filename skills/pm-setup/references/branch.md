# Branch rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step creates, switches, or carries an item branch.

## Feature branches (mandatory)

Item work happens on named feature branches, not on the PM branch, unless
the user asks to stay there (rule 2). The skills move the session to the
right branch; they do not leave it to the user to notice. PM edits made
while no item is active (`pm-item`, `pm-review`, `pm-strategy`) are not
item work: their PM commits land on the PM branch, or on the current
branch when it is a **Pending pull request** (`<pm-setup skill>/references/commit.md`:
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
