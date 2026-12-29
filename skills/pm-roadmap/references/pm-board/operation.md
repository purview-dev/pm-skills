# pm-board operation

**Outcome:** Render columns from current PM state; for edits, verify the resulting move, status, position and commit outcome.

Show the task board, and apply one move, add, insert, or close on it. A
view writes nothing; an edit writes `ROADMAP.md` and, for a close,
`LOG.md`.

Read `<pm-setup skill>/references/rules.md` and
`<pm-setup skill>/references/workflow.md` once per session; apply
`<pm-setup skill>/references/orchestration.md` and the configured PM root. Read as applicable: `<pm-setup skill>/references/edits.md`.

## Modes

| Mode | When | Effect |
| --- | --- | --- |
| `view` | Default: "board", "kanban", "what's in progress" | Render the board; write nothing |
| `move <ID> <column> [<position>]` | "move R-012 to Next", "put R-012 at the top" | Move one card to `now`, `next`, `foryou`, `waiting`, `later`, or `done` |
| `add <title> [<column>] [<position>]` | "add a card for ..." | Create one item, challenged first |
| `insert <ID> <before \| after> <ID>` | "put R-012 before R-008" | Reposition one item in its section |

If the request fits no mode, ask one choice question with the 2 or 3 most
likely modes as options.

## Guard

- If `<PM root>/config.md` or `ROADMAP.md` is missing: `No <PM root>
  state. Delivery planning is not initialized.` Stop.
- If a workflow is active, only `view` may run, and only when the user
  asked for it (Non-interruption rule 3). Render the board, then resume the
  step in progress. Every edit mode applies Non-interruption rule 4.
- Never write `NOW.md`. The `Now` column is the active item. To change it,
  run `pm-next` (claim) or `pm-checkpoint` (switch or done), then return
  here.
- If the ID is not found in `ROADMAP.md` or `LOG.md`, reply `<ID> not
  found.` and list the open IDs. Stop.
- A `Done` entry is history. It is never moved back; restore the work as a
  new item with a new ID.

## Steps

1. Read `NOW.md`, `ROADMAP.md`, `LOG.md`, `STRATEGY.md`, and `config.md`.
   Read `STACK.md` when it exists and count its entries. Count the open
   inbox and the `Discuss: yes` files (`<pm-setup skill>/references/rules.md`: Shared definitions). If `NOW.md` has
   a plan, count its checkboxes.
2. Build the columns:
   - `Now`: the active item in `NOW.md`, with its stage and step count;
     its owner and size are `NOW.md`'s `Owner` and `Size` fields.
   - `Next (agent)`: `## Next` items with `Owner: agent` or `both`, in
     roadmap order. Include `Status: paused`.
   - `For you`: `Owner: user` items in `## Next`, in roadmap order, plus
     any open question in `NOW.md`.
   - `Waiting`: blocked items, and items whose `Depends on` is not in
     `## Done`; show the reason.
   - `Done`: `## Done` lines in `LOG.md` within the board window in
     `config.md`.
3. For `view`, render the template and stop.
4. For an edit, resolve the destination to one shared operation:
   - `add`: apply the shared `add` with the requested column and position.
     `For you` sets `Owner: user`; `Waiting` adds it to Next and blocks it;
     `Next` keeps the agent owner. With no column, ask one choice question
     `Where should "<title>" start?` with `Next`, `For you`, and `Later
     (recommended)` as the options; a `Later` card is named in `Changed` but
     does not appear on the board.
   - `insert`: apply the shared `insert`; the section does not change.
   - `now`: run `pm-next <ID>`. A board never claims an item itself.
   - `next`: `move <ID> next <position>`. If the card is in `Waiting`,
     `unblock` it first. Set `Owner: agent` when the card comes from
     `For you` and the user chose the agent column; keep `Owner: both` when
     it already is.
   - `foryou`: `move <ID> next <position>` and set `Owner: user`.
   - `waiting`: `move <ID> next <position>` and `block` it with the reason
     the user gives, or keep it `ready` under an unfinished `Depends on`.
   - `later`: `move <ID> later <position>`. The card leaves the board.
   - `done`: for the active item run `pm-checkpoint` (done); otherwise run
     `pm-item done <ID>` after the same evidence check. The completion
     record is committed on the item's branch and rides its pull request.
5. For a dispatched claim, switch or completion, refresh the board from
   that skill's result; never repeat its questions, writes or commit.
   Otherwise apply the shared **Apply, then verify** edit rule once. Name
   items newly claimable or blocked.

## Output

```markdown
## Board <YYYY-MM-DD>

| Column | ID | Title | Owner | Size | Detail |
| --- | --- | --- | --- | --- | --- |
| Now | R-007 | Tenant billing | agent | M | execute, 4/9 steps |
| Next (agent) | R-008 | Invoice email | agent | S | ready |
| For you | R-009 | Open a Stripe account | user | S | blocks R-008 Invoice email |
| Waiting | R-010 | Usage export | agent | M | needs R-008 Invoice email |
| Done | R-006 | Tenant model | agent | M | 2026-10-28 |

- Inbox: <n> open, <n> to discuss. Later: <n>.

## Changed

- <R-012: For you -> Next top | none>

## Next

- <Next outcome, status and observable check; omit if none>

## Note

- <commit result | none>
- <Stacked: n (ID stage) | none>
```

Omit `Changed` in view mode. Omit `Note` when there is nothing to report.
