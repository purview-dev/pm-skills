# pm-status: default procedure

Read only when selected by the capability router. Relative reference paths resolve from the capability directory.

Show the project summary or the user's own queue. Read-only.

Read `<pm-setup skill>/references/rules.md` and
`<pm-setup skill>/references/workflow.md` once per session; apply
`<pm-setup skill>/references/orchestration.md` and the configured PM root. Read as applicable: `<pm-setup skill>/references/edits.md`.

## Views

| View | When | Shows |
| --- | --- | --- |
| `summary` | Default | One screen: now, next, inbox, review |
| `mine` | "What do I need to do", "my tasks" | The user's queue only |

For the task board, run `pm-board`. For the full roadmap, run `pm-roadmap`.
For the ordered queue, landing state, and the one next step without starting
anything (the `what's next` command), run `pm-up-next`.

## Guard

- If `<PM root>/config.md` is missing: `No managed PM state at <PM root>. Delivery planning is not initialized.`
  Stop.
- If the user asks for the board, the roadmap, or the up-next queue, run
  the matching skill instead.
- If a workflow is active, render the view when the user explicitly asked
  for it (Non-interruption rule 3), then resume the step in progress. Do
  not move, add, or close anything.

## Steps

1. Read `NOW.md`, `ROADMAP.md`, `LOG.md`, `STRATEGY.md`, and `config.md`;
   read `STACK.md` when it exists and count its entries. Count the open
   inbox and the `Discuss: yes` files (`<pm-setup skill>/references/rules.md`: Shared definitions). If `NOW.md` has
   a plan, count its checkboxes. When `<PM root>/decisions/` exists, count
   the `ADR-*.md` files by their `Status` line.
2. Evaluate **Review due** (`<pm-setup skill>/references/rules.md`: Shared definitions) and which Next items are
   claimable.
3. Render the requested view with the matching template below.

## Output: summary

```markdown
## Status

- Now: <ID Title (stage, done/total steps) | idle>
- Focus: <M Name, done/total | none set>
- Next (<n>/<max>): <ID Title [owner, size, status]>, ...
- Later: <n> items
- Stack: <n suspended | none>
- ADRs: <n> accepted, <n> proposed
- Inbox: <n> open, <n> to discuss
- Review: <due | not due> (last: <date | never>)

## Blocked

- <ID Title: reason, since date>

## Next

- <Next outcome, status and observable check; omit if none>

```

Omit the `ADRs` line when the decisions folder is missing or holds no ADR.

## Output: mine

```markdown
## For you

1. <ID Title>
   - Done when: <check>
   - Unblocks: <ID> <title>, <ID> <title> | nothing
2. <Open question from NOW.md or a brief, with its file>

## Next

- <Next outcome, status and observable check; omit if none>

```
