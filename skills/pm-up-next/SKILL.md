---
name: pm-up-next
description: Use when the user asks what is next, what's next, what is up next, what to do next, what the next step is, what to work on next, or wants to see the ordered queue without starting an item. Shows the active item, any completion or pull request waiting to land, the ordered Next queue, the next items from Later, and one plain-language next step. Read-only.
---

# pm-up-next

Show the ordered queue, any item or pull request waiting to land, and the
one next step. This skill never claims an item: starting one is `pm-next`.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions, Roadmap order and edits, and
Communication contract; follow the Non-interruption rules in the pm-skills
section of the agent instructions file (`AGENTS.md` or `CLAUDE.md`). PM
root is its `PM state directory` setting (default `planning/`).

## Guard

- If `<PM root>/config.md` or `NOW.md` is missing: `No managed PM state at <PM root>. Delivery planning is not initialized.` Stop.
- If a workflow is active, render the view when the user explicitly asked
  for it (Non-interruption rule 3), then resume the step in progress. Do
  not claim, move, or add anything.
- If `NOW.md` lacks the fields `pm-resume` requires, say it is malformed
  and stop.

## Steps

1. Read `NOW.md`, `ROADMAP.md`, `STRATEGY.md`, `LOG.md`, `config.md`, and
   `STACK.md` (when it exists).
2. Evaluate **Review due**, **Drift**, **Uncommitted PM state**, and the
   **landing state** (`<pm-setup skill>/references/rules.md`: Review due;
   `<pm-setup skill>/references/sync.md`: Drift, Uncommitted PM state,
   Pending pull request). The current branch is in a landing state when
   `LOG.md` has a `## Done` line whose `Result: branch <branch>` matches it
   and the branch is not merged into `<remote>/<PM branch>`; it is a
   **Pending pull request** when that branch has an upstream. Read
   `## Landing` `Merge` from `config.md`: `auto` means landing is
   authorised and `pm-checkpoint` (`done`) or an explicit continuation
   lands it automatically; `manual` or missing means landing needs the
   user's authorisation.
3. Build the queue:
   - `Next`: every `## Next` item in roadmap order, with owner, size,
     status, and whether it is claimable.
   - `After that`: up to 3 items from `## Later` in the focus milestone
     first, then by dependency, then by `Serves` order in `VISION.md`.
   - `For you`: up to 3 `Owner: user` items in `Next`, flagging the ones
     that block agent items, plus any open question in `NOW.md`.
4. Pick the one next step, in this order:
   - continue the active item;
   - finish a completion or pull request waiting to land on the current
     branch; do not claim another item before its required terminal stage
     and sync. With `Merge: auto`, the step is landing automatically; with
     `Merge: manual`, the step is to wait for review or land when
     authorised;
   - when no item is active and `STACK.md` has an entry, `pm-checkpoint`
     (`pop`);
   - the first claimable item in `Next`;
   - the user task that unblocks the most items;
   - `pm-review` when review is due;
   - `pm-rejoin` when the state has drifted.
5. Render the template. Status-only requests stop here. For explicit
   continuation apply interaction/ownership gates and run the authorised
   action; otherwise ask only if the user requested a choice:
   - Completion or pending pull request: `<ID> <title> is waiting to land
     (Landing Merge: <manual | auto>). What next?` with `Land it
     (recommended)` (invoke the finish skill) and `Show the board` (run
     `pm-board`). With `Merge: auto`, continue landing within the run
     without asking.
   - Idle with a stacked operation: `Resume <stacked ID> <title>?` with the
     options `Resume it (recommended)` (run `pm-checkpoint` pop) and
     `Show the board` (run `pm-board`).
   - Idle: `Start <ID> <title> now?` with the options `Start it
     (recommended)` (run `pm-next`) and `Show the board` (run `pm-board`).
   - Active: `Continue <ID> <title>?` with the options `Continue
     (recommended)` (run `pm-resume`) and `Show the board` (run `pm-board`).
   - No claimable item: `Review and prioritise the backlog?` with the options `Review it
     (recommended)` and `Show the roadmap` (run `pm-roadmap`).

## Output

```markdown
## Up next <YYYY-MM-DD>

- Now: <ID Title (stage, done/total steps) | idle>
- Landing: <ID Title on <branch>, <pending pull request | completion waiting to land>, Landing Merge: <manual | auto> | none>
- Focus: <M Name, done/total | none set>
- Next: <n>/<max> (<n> claimable, <n> for you)

## Next queue

1. <ID Title> [owner, size, status] - <why here>
2. <ID Title> [owner, size, status] - <why here>

## After that

- <ID Title> (<milestone>, <size>) - <why it follows>
- <ID Title> (<milestone>, <size>) - <why it follows>

## For you

- <ID> <title>: Done when <check>, unblocks <ID> <title>, ... | nothing

## Next

- <The one next step in plain language, with its observable check; omit if none>

## Note

- <review due, drift, uncommitted PM state, stacked operations, or none>
```

The `Next queue` lists every item in `Next`; it is exempt from the 5-bullet
limit. Omit `Landing` when no completion or pull request is waiting, `After
that` or `For you` when empty, and `Note` when there is nothing to report.
