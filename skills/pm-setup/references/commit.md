# Commit rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step commits PM state.

## Committing PM state (mandatory)

A **PM commit** persists owned PM state per policy; never hand routine
commit work to the user.

1. **Read the policy** from `config.md`'s `Commits` section: `PM state commit:
   always | ask | never`, `PM branch: <branch>`, and `Export on commit:
   always | if present | never`. A missing section (before version 5) means
   `ask`, with the main worktree's current branch as the PM branch; a missing
   `Export on commit` (before version 14) means `if present`. The policy is
   the user's standing answer: on `always`, never ask.
2. **Check the changes** in the **commit worktree**: the main worktree, or
   the one holding the item's branch for a Completion record. Read
   **Uncommitted PM state** (`<pm-setup skill>/references/git.md`). Compare
   to pre-write status/index snapshots; select only owned changed paths
   plus explicitly authorised captures. Preserve pre-existing edits.
3. **Choose the branch.** The target is the item's session branch when an
   item is active and checked out, including a Completion record in another
   worktree; otherwise the PM branch. Run `git -C "<commit worktree>" branch
   --show-current`. Honour a requested stay/pending PR. If the expected
   move is already authorised and safely possible under branch.md, perform
   it; otherwise ask `The
   worktree is on <branch>. How should the PM state be committed?` with
   `Switch to <PM branch> and commit (recommended)`, `Commit on <branch>`,
   and `Leave it uncommitted`. Offer the switch only when every changed path
   is inside the PM root; otherwise omit it and say which path blocks it. The
   switch runs **Pull latest** after it and stays on the PM branch. When
   `<branch>` is a **Pending pull request**, or the user asked to stay on it
   (`<pm-setup skill>/references/branch.md`: Feature branches), put `Commit on
   <branch> (recommended)` first. Never open a pull request whose only change
   is PM state.
4. **Commit nothing** when a merge, rebase, cherry-pick, revert, or
   bisect is in progress. For a failed commit inspect the cause and apply
   recovery.md within the PM root; repair a failed pre-commit hook only
   inside that root, then retry once. Preserve foreign work and the index.
   If still blocked, show the git output and exact next action. Never
   `--no-verify`, `stash`, or `reset` to force a commit.
5. **Ask, unless the policy says otherwise.** On `ask`, ask `Commit the <n>
   changed PM files?` with `Commit them (recommended)` and `Leave them
   uncommitted`; free text is the message. On `always`, commit without
   asking. On `never`, report uncommitted per policy; do not suggest commands.
6. **Lint, then refresh the export**, after the last PM file and before step
   7, or before the `Note` on `never`. Skip both on `Leave them uncommitted`
   or `Leave it uncommitted`.
   - **Lint** (**PM file format**). With Bun and `pm-lint`, run `bun <pm-lint
     skill>/scripts/lint.ts fix <changed PM paths> --root "<commit
     worktree>"`, which fixes layout and checks. Correct each remaining error
     this run wrote and run it again; an error in a file this run did not
     write goes in the `Note` as `Lint: <n> errors (<file>:<line> <rule>)`
     for its owner. When a pre-commit hook runs `pm-lint` and the commit
     fails, step 4 applies. Without Bun or `pm-lint`, add `PM files not
     linted: <Bun | pm-lint> is not installed.`
   - **Refresh the export** when `Export on commit` is `always`,
     `targeted`, or `if present` and `planning.json` exists in the worktree,
     and a changed path is a PM file other than the **Export file** and
     **Export schema**. With `targeted`, run `pm-export` (`write`) with
     `--changed <those changed PM paths>`: it writes only the keys they feed,
     writes nothing when they are unchanged, and refuses a change that
     reaches beyond them. On refusal, diagnose ownership rather than widen
     to a full refresh. Full refresh only if all affected PM input changes
     and export paths are owned; otherwise preserve the export and apply
     recovery.md. If required refresh cannot be safely verified, stop the
     commit; never embed unrelated edits in the derived export.
7. **Run these two commands, in this order:**

   ```bash
   git -C "<commit worktree>" --literal-pathspecs add -A -- <exact owned PM paths>
   git -C "<commit worktree>" --literal-pathspecs commit --only -m "<message>" -- <exact owned PM paths>
   ```

   Use literal exact paths; reject overlap with pre-existing edits unless
   separately approved. Verify other index entries and working files are
   unchanged; owned paths are committed. Never sweep the whole root.

8. **Message:** `docs(pm): <verb> <what changed>`, at most 72 characters, for
   example `docs(pm): close R-007 tenant billing` or `docs(pm): pause R-007
   at execute`. Use the repository's own convention when its instructions
   state one.

Rules:

- One commit per skill run, after the last PM write, and none for a skill
  that wrote nothing.
- Preserve leftovers from earlier sessions. Explicitly handed-off captures
  from the owning workflow may join its commit; never include foreign work.
- Commit the PM root only. Source, specs, plans, and agent instruction files
  are never included.
- `pm-park` never commits, `pm-risk` never commits in capture mode, and
  `pm-adr` never commits during a workflow: they return in one line. Their
  files are linted and committed by the next skill that commits, usually
  `pm-checkpoint`.
- The **Export file** and **Export schema** are ordinary PM files in the PM
  root, so the same commit covers them. `pm-export` is the only writer,
  including step 6's refresh, so a PM commit never leaves the export behind
  the Markdown.
- A PM commit never pushes, tags, merges, rebases, or creates or deletes
  branches.
- Report one `Note` line: `<short sha> <subject>`, `PM state unchanged`, or
  `PM state left uncommitted: <n> files`.
- On a **Pending pull request**, add `Push <branch>: this PM commit is not in
  the pull request yet.` A pull request that merges without that push never
  delivers it. PM skills never push; `pm-ship` (rule 11) pushes the item
  branch.

### Completion rides the branch

A **Completion record** is committed on the branch that delivers the item,
inside its pull request, before CI runs. It is never committed to the PM
branch after the merge and never gets its own pull request.

The finish order is fixed:

1. Every plan checkbox is checked and `Done when` passes on the branch.
2. `pm-checkpoint` (`done`) writes the record and commits it with `docs(pm):
   close <ID> <slug>` on the item's session branch.
3. The finish step pushes that branch and opens the pull request, so the
   record is in it from the first CI run.
4. If CI fails, `pm-ship` fixes it on the same pull request, re-checks
   `Done when`, and pushes; the record stays. Only when `Fix attempts` run
   out, or `Done when` fails, does `pm-revise` (`fix-in-place`) remove the
   `## Done` line and restore `NOW.md`; steps 1 to 3 then re-run on the
   same pull request, never a new one (ADR-028).
5. While the pull request is pending, the session stays on the item's branch
   (`<pm-setup skill>/references/branch.md`: Feature branches, rule 5).
6. The merge carries the record to the PM branch.

The commit worktree:

- Start from the **PM base** (`<pm-setup skill>/references/sync.md`), so fetch
  first. When the item's branch is the PM branch, write in place. Otherwise
  compare the branch with the **PM base** (`git log --oneline <PM base>..HEAD`).
  When the branch is ahead of the PM base only by its own PM commits (the
  claim, captures, ADRs, export refresh, and checkpoints this item wrote),
  apply the record to the item branch's current contents and write and commit
  in the worktree holding it. When the PM base holds PM commits the branch
  lacks, read `LOG.md`, `NOW.md`, `ROADMAP.md`, `STRATEGY.md`,
  `ENGINEERING.md`, and the brief from the **PM base** (`git show <PM
  base>:<PM root>/<file>`), reapply the branch's own changes to those files,
  then apply the record. The PM-base read exists to avoid reverting PM state
  gained after the branch was cut; never replace a branch file wholesale with
  the PM base version, which drops the item's ADRs, captures, and export
  refresh.
- Stop when the PM branch and its remote have diverged, or when either
  worktree has uncommitted PM changes except explicitly owned captures.
  Include those only on the item worktree; preserve foreign captures and
  report them. Never silently sweep an inbox, decisions folder or risks file.
- A completion that did not ride its branch is **Merged-unclosed**:
  `pm-rejoin` closes it on the PM branch, with a `Note` that the next branch
  carries it when the PM branch is protected. Never its own pull request.
