# Edit rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step changes the roadmap or challenges an idea.

## Roadmap order and edits (mandatory)

`ROADMAP.md` has two sections: `## Next` (ordered, at most the max in
`config.md`) and `## Later` (grouped by milestone where one is set). An
item's position is the order of its `### <ID> <Title>` block in its
section. In `Later`, milestone groups follow the order in `STRATEGY.md`,
with `Unassigned` last. IDs never change and are never reused when an item
moves.

The edit skills `pm-board`, `pm-roadmap`, `pm-item`, `pm-review`,
`pm-strategy`, `pm-checkpoint`, `pm-next`, `pm-bug`, `pm-revise`,
`pm-risk` (mitigate), and `pm-docs-site` (plan) apply these operations. The
view skills `pm-status`, `pm-board`, `pm-roadmap`, and `pm-up-next` read
the same state and render it without changing the order or writing.

- **Position:** `top`, `bottom` (the default), `before <ID>`, or
  `after <ID>`. `before` and `after` name an item in the destination
  section.
- **move `<ID>` `<next|later>` [`<position>`]:** change section and
  position in one step. Keep every field, including `Status`; a plain
  `move` never unblocks an item or marks it ready. `unblock` is a separate
  operation, run by the board's `Waiting -> Next` column move. In `Later`,
  keep the item under its `Milestone` group.
- **add `<title>` [`<next|later>`] [`<position>`]:** create one item with a
  new ID, the required fields, and `Status: ready`. The default is the
  bottom of `Later`, under its milestone. Apply Challenge protocol checks
  1, 2, and 5.
- **insert `<ID>` `<before|after>` `<ID>`:** move an existing item within
  its section. It is a `move` that leaves the section unchanged.
- **Board columns:** `Next -> Now` is `pm-next` (claim);
  `Now -> Next` is `pm-checkpoint` (switch); `Next -> For you` and
  `For you -> Next` change `Owner`; `Next -> Waiting` is `block` or
  `depends`; `Waiting -> Next` is `unblock`; `-> Done` is `pm-checkpoint`
  done for the active item or `pm-item done` for a user task, and its
  Completion record is committed on the item's branch. `Done` is
  history in `LOG.md`: a done item returns only as a new item with a new
  ID.
- **Full Next:** when a move, insert, or add would put `Next` over the max,
  move the bottom item of `Next` to the top of `Later` in the same
  operation and name it in the output. Never exceed the max and never drop
  an item.
- **Active item:** the active item is in `NOW.md`, not in `ROADMAP.md`.
  Move it with `pm-checkpoint` (switch). No board or roadmap edit writes
  `NOW.md`.
- **Preserve fields:** keep every field the operation does not change,
  including `Brief`, `Paused checkpoint`, `Note`, and `Revisits`. Dependency
  and cycle checks apply whenever `Depends on` changes.
- **Apply, then verify:** a view writes nothing. An edit shows one change
  line with title and position. Reuse an explicit or settled choice; ask
  only about unresolved material changes, including a displaced Next item
  not covered by the request. Apply once, re-read the resulting state, and
  make one PM commit (commit.md).

## Challenge protocol (mandatory)

Every idea, feature, roadmap item, vision line, milestone, bet, or priority
order is challenged before it is accepted. This applies equally to ideas
from the user and to the agent's own proposals. It applies in `pm-init`,
`pm-shape`, `pm-discover`, `pm-strategy`, `pm-purview`, `pm-review`,
`pm-item` (add and edit), `pm-board` and `pm-roadmap` (add),
`pm-next` (before claiming), `pm-bug` (duplicate, severity, and impact),
`pm-revise` (the scope of the rework), `pm-risk` (add, re-rating, and
mitigate), `pm-engineering` (add and change), and `pm-docs-site` (plan).
It never applies to `pm-park` or `pm-risk` capture during a workflow.

1. **Problem:** what problem, for whom, and what evidence shows it exists
   (code, data, user reports, `LOG.md`). If there is none, say so.
2. **Fit:** which `V` line and milestone it serves. Flag any conflict with
   `Out of scope` in `VISION.md` or `Not doing` in `STRATEGY.md`, and any
   earlier drop in `LOG.md`.
3. **Alternatives:** diverge before recommending. Compare do nothing,
   the smallest useful outcome, and a genuinely different approach when
   feasible. Avoid invented distinctions; name comparative value, cost,
   risk and reversibility, then choose on evidence.
4. **Ramifications:** data and migrations, security and privacy,
   performance, user experience, operations and cost, maintenance,
   dependencies on and from other items, and reversibility. Name the
   concrete material effect; omit unaffected areas and state when none
   are found.
5. **Cost:** size, and which item in Next it delays.
6. **Assumptions:** what must be true, and the signal that would show it
   is wrong.
7. **Agent proposals:** before recommending anything, state the strongest
   argument against it.

How to challenge:

- Make each challenge a concrete claim with evidence (`src/billing.ts`
  has no tenant column), not a vague doubt.
- Scale it: size `S` with a clear problem needs checks 1, 2, and 5 only;
  size `M`, `L`, and anything strategic needs all of them.
- Record each material challenge, evidence and settled answer with its
  rationale in the applicable authoritative file. Ask only about unresolved
  choices; a challenge is not itself a reason to ask again.
- Accept the user's decision once it is made. Do not raise the same
  challenge again unless new evidence appears; then cite it.
