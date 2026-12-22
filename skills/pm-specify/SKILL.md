---
name: pm-specify
description: Use when the user wants to define, import, interrogate, or evolve a product specification, including a sustained question-and-answer discovery session that spans many domains or sessions.
---

# pm-specify

Maintain a durable, living product specification independently of delivery.
It describes the product and its boundaries, not a backlog or a build plan.
Use no fixed number of sections, questions, or pages.

Read pm-setup's rules.md, workflow.md, and references/specification.md.
Apply the upgrade gate and PM git/commit rules. If not initialised, offer
pm-init with the lean entry route; do not invent a roadmap to start discovery.
Use the main worktree; respect another session's claim and open discovery.
Never operate on another session's files. Do not require code to exist.

## Modes

- **start / continue:** inspect existing product files and prior decisions,
  establish the purpose and depth, propose a coverage map, then interview.
- **import:** inventory supplied specifications, transcripts and design
  artefacts; preserve originals and provenance. Reconcile into active
  requirements, distinguishing approved, proposed, unresolved and conflicting
  material. Never treat an agent's prior suggestion as user approval.
- **revise:** locate the affected requirement, present relevant existing
  wording and consequences, agree the change, then update all affected areas.
- **status:** read the index and current discovery checkpoint; show coverage,
  unresolved conflicts and the next question without writing.
- **baseline:** review completeness for the agreed scope, traceability,
  contradictions, constraints and outstanding research. Get explicit approval
  before marking a baseline; a baseline is not permission to implement.

## Discovery loop

1. Read the index, current area and relevant cross-cutting constraints; read
   additional areas only when needed. Understand the user's vision, existing
   evidence, intended actors and outcomes before proposing technical choices.
2. Propose a product-specific coverage map. Include explicit exclusions,
   delivery horizons, success measures, non-functional requirements,
   failure modes, and risks when relevant. Grow or merge areas as understanding
   improves. Record why an area is deferred or not applicable.
3. Identify the highest-value unresolved decision. Explain its implications,
   offer 2–4 genuinely distinct choices (recommended first), including a
   hybrid when useful; ask one question and wait. Accept short selections,
   corrections, caveats, free text, and a changed direction. If there is no
   interactive question tool, ask in prose with descriptive options; if the
   user has explicitly chosen lettered selections, honour that convention.
4. Interpret the answer against the exact question. Clarify only material
   ambiguity; never equate a terse selection with approval of unrelated
   decisions. Record the actual answer, rationale, conditions, exceptions,
   scope and status in the relevant file. Update the active requirement,
   affected areas and discovery checkpoint before asking the next question.
   Use the configured PM commit procedure; if persistence fails, stop asking
   questions, report the failure, and preserve the unsaved answer visibly.
5. Challenge contradictions, feasibility, risks, and assumptions without
   steering the user into a predetermined answer. Research evidence when
   needed; record source, date, applicability and uncertainty. Never weaken
   an explicit safety, privacy, or legal constraint for convenience.
6. At each area boundary, show a compact synthesis, unresolved issues and
   cross-area effects. Give the user an opportunity to correct it. Do not
   demand repetitive approvals for decisions already settled. Update coverage
   and checkpoint, and proceed only within the agreed discovery scope.
7. On pause, interruption or compaction, keep the exact pending question,
   options and next action in DISCOVERY.md. On resume, use the files, not
   reconstructed chat memory. Do not repeat answered questions.
8. When the user wants delivery, hand the approved subset to pm-strategy
   or pm-shape with requirement IDs and scope. Do not generate implementation
   tasks automatically, mark future vision as v1, or claim a roadmap item.

## Output

For an interview turn: recorded change (IDs and paths), any important
consequence, and one next question. For status or baseline: coverage,
open decisions, conflicts, and one next action. State unverified assumptions.
