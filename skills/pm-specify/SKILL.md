---
name: pm-specify
description: Use to define, revise and maintain product requirements and decisions.
---

# pm-specify

**Outcome:** Verify canonical requirement changes, journal application and checkpoint, or source the read-only answer; preserve unresolved questions.

Maintain a durable, living product specification independently of delivery.
It describes the product and its boundaries, not a backlog or a build plan.
Use no fixed number of sections, questions, or pages.

Read `<pm-setup skill>/references/rules.md`, `<pm-setup skill>/references/workflow.md`,
and `<pm-setup skill>/references/specification.md`.
Read `references/discovery.md` for the durable interview protocol. Assess
entry with `bun <pm-specify skill>/scripts/entry.ts --root .` (optional
`--pm-root <directory>`). Follow its route and the entry rules in discovery.md.
A standalone book needs neither Git nor PM initialization. For managed
projects apply the upgrade and PM ownership/commit gates in the main
worktree. Never operate on another session's files.
Follow `<pm-setup skill>/references/orchestration.md`. In unattended mode
research and draft proposed requirements from evidence and delegated
constraints; use agreed status only for actual authorised decisions.
Persist pending material questions and stop at agreement or baseline
gates; do not simulate interview answers or turn draft assumptions into
approved requirements. A request for Q&A selects interactive discovery
regardless of the configured preference.

## Modes

- **start / continue:** inspect existing product files and prior decisions,
  establish the purpose and depth, propose a coverage map, then interview.
- **import:** inventory supplied specifications, transcripts and design
  artefacts; preserve originals and provenance. Reconcile into active
  requirements, distinguishing approved, proposed, unresolved and conflicting
  material. Never treat an agent's prior suggestion as user approval.
- **revise:** locate the affected requirement, present relevant existing
  wording and consequences, agree the change, then update all affected areas.
- **pause / resume:** preserve or recover the exact pending turn, transferring
  ownership explicitly when required; never create a delivery claim.
- **status:** read the index and current discovery checkpoint; show coverage,
  unresolved conflicts and the next question without writing.
- **reconcile:** record actual implementation or release evidence from a
  verified revision and confirmed release, respecting PM ownership. Do not
  mark merge as release or infer a passed criterion from plan checkboxes.
- **baseline:** review completeness for the agreed scope, traceability,
  contradictions, constraints and outstanding research. Get explicit approval
  before marking a baseline; a baseline is not permission to implement.

Before assigning new IDs, run the product tool next-id in the selected
workspace with explicit --pm-root, under the applicable ownership guard. Use status/impact to check existing IDs and
transitive dependencies; never allocate concurrently from a stale snapshot.
Use structured acceptance and delivery fields in specification.md.
For baseline and material revisions validate the journal and invoke pm-analyse; retain the results
and ask only about material unresolved issues.

## Discovery loop

1. Read the index, current area and relevant cross-cutting constraints; read
   additional areas only when needed. Understand the user's vision, existing
   evidence, intended actors and outcomes before proposing technical choices.
2. Propose a product-specific coverage map. Include explicit exclusions,
   delivery horizons, success measures, domain terminology/invariants, user journeys, data ownership/lifecycle, system boundaries, non-functional requirements,
   failure modes, and risks when relevant. Grow or merge areas as understanding
   improves. Record why an area is deferred or not applicable.
3. Reuse known answers under workflow.md, including cross-area
   decisions and the journal. Identify the highest-value unresolved decision.
   Record a stable semantic `decisionKey` for new questions; if revisiting
   a settled decision, record `revisits` (prior Q-ID) and `revisitReason`.
   Run the journal validator with `--before-question` before asking a new
   question; resume a legacy pending question without rewriting the journal.
   If rejected, restore only the unasked, uncommitted candidate and its
   checkpoint to their prior state; never rewrite durable answers/history.
   Explain its implications,
   offer 2–4 genuinely distinct choices (recommended first), including a
   hybrid when useful; persist the exact question, options and recommendation in the journal before asking one question and waiting. Accept short selections,
   corrections, caveats, free text, and a changed direction. If there is no
   interactive question tool, ask in prose with descriptive options; if the
   user has explicitly chosen lettered selections, honour that convention.
4. Interpret the answer against the exact question. Clarify only material
   ambiguity; never equate a terse selection with approval of unrelated
   decisions. Append the literal answer (sanitise secrets), then record rationale, conditions, exceptions,
   scope and status in the relevant file. Update the active requirement,
   affected areas and discovery checkpoint before asking the next question.
   Append its application decision and affected requirement IDs; validate the journal.
   Use configured PM commits only for managed projects. On persistence
   failure preserve the answer visibly and follow recovery.md; do not ask
   another question until the transaction is verified.
5. Challenge contradictions, feasibility, risks, and assumptions without
   steering the user into a predetermined answer. Research evidence when
   needed; record source, date, applicability and uncertainty. Never weaken
   an explicit safety, privacy, or legal constraint for convenience.
6. At each area boundary, check capture/coverage and show a compact synthesis, unresolved issues and
   cross-area effects. Give the user an opportunity to correct it. Do not
   demand repetitive approvals for decisions already settled. Update coverage
   and checkpoint, and proceed only within the agreed discovery scope.
7. On pause, interruption or compaction, keep the exact pending question,
   options and next action in DISCOVERY.md. On resume, validate the journal; recover an answered-but-unapplied turn before asking again. Use the files, not
   reconstructed chat memory. Do not repeat answered questions.
8. When the user wants delivery from a standalone book, offer explicit
   promotion in place through pm-init first. For managed delivery hand the
   approved subset to pm-strategy
   or pm-shape with requirement IDs and scope. Do not generate implementation
   tasks automatically, mark future vision as v1, or claim a roadmap item.

For revision, run impact before changing the wording; if delivery.json exists, run the delivery impact command in `<pm-setup skill>/references/delivery.md` to identify dependent experience, architecture, contracts, operations and tests; record old/new scope,
affected tests, released behaviour, and any separately approved delivery
work. Preserve evidence under old fingerprints, never mark the new wording
verified without new evidence.

## Output

For an interview turn: recorded change (IDs and paths), any important
consequence, and one next question. For status or baseline: coverage,
open decisions, conflicts, and one next action. State unverified assumptions.
