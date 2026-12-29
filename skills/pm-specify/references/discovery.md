# Durable decision-led discovery

Applies to new interviews and continuing older product specifications.
A user need not know skill names. Route requests to define the product,
work through its direction step by step, capture decisions, or build a
specification to pm-specify. Never force delivery or architecture.

## Entry and ownership

Assess before writes. Use the reported book root explicitly for all tools.

- **New / unmanaged workspace:** create only SPECIFICATION.md and the
  specification directory (checkpoint, journal, areas) under the safe book
  root. No Git initialization, agents file, config, vision, roadmap or
  implementation is implied. Inspect supplied material and relevant code
  read-only; distinguish observed behaviour, intended behaviour, proposals
  and actual agreement, with source and date. Existing code is not approval.
- **Standalone book:** resume or revise in place, preserving IDs, journal,
  and history. Write `Session: standalone` in the checkpoint — one constant,
  never the agent's own session id, so a later context continues the same
  book rather than looking like a rival editor. Do not infer sole ownership
  from a directory. Verify no competing editor before taking ownership;
  re-read the checkpoint/journal before each write.
- **Managed:** use the configured root and existing main-worktree,
  upgrade, ownership and commit policy. Do not interrupt an active claim.
- **Blocked / legacy collision:** inspect existing material without edits,
  resolve partial state or agree an alternate empty book root. Import
  original artefacts additively; never overwrite a foreign planning folder.
- **No writable workspace:** conduct a clearly provisional conversation;
  offer a writable destination before claiming any answer was saved. Do not
  promise durable resume until the book exists.

Record custom book roots in handover and supply them on resume. On PM
setup/delivery requests offer pm-init promotion in place, preserving IDs,
answers and open issues. No repeated interview or automatic roadmap.

## Agree the conversation contract

Ask about purpose, scope and depth once. Use continuous numbered questions
and stable lettered options when the user prefers them. A recommendation
is advice, not acceptance. Let the user answer C, C with B, skip, defer,
revisit, or give an entirely new alternative. Do not normalize a hybrid
into the closest choice. When a response changes direction, stop the
original line of questioning and reconcile affected decisions first.
Ask only the decision with the highest value of information. A later
question may branch or disappear based on an earlier answer.

Maintain a coverage table in SPECIFICATION.md: area, scope, status,
material open questions, dependencies, horizon and link to canonical area.
Seed from the actual product, not a canned questionnaire. Review vision,
personas, outcomes, ownership, domain, core experiences, edge cases,
business constraints, regional differences, accessibility, security,
privacy, safety, commercial rights, operations, engineering and delivery
horizons only where relevant. Include explicit exclusions, and distinguish
v1 from future intent and research. Record why anything is not applicable
or deferred. Allow new areas and personas late in the interview.

## Durable transaction per answer

Maintain `specification/DISCOVERY-JOURNAL.md` as an H1 and one fenced
`jsonl` block. Each line is a JSON object, append before the closing fence.
No transcripts unrelated to product decisions, private credentials or
sensitive personal data; redact them visibly. Use Q-001, Q-002, etc.,
unique throughout the product. An old book can start at Q-001 without
fabricating historic events.

- Question: `{"type":"question","id":"Q-001","area":"ownership","decisionKey":"content-ownership","text":"Who owns content?","options":[{"key":"A","label":"Platform"},{"key":"B","label":"Creator"}],"recommended":"B"}`
- Answer: `{"type":"answer","id":"Q-001","text":"B, except licensed material subject to rights"}`
- Applied: `{"type":"applied","id":"Q-001","requirements":["PS-001","PS-002"],"disposition":"agreed","reason":"Creator ownership with license exception"}`
- Withdraw: `{"type":"withdrawn","id":"Q-002","reason":"User changed direction"}`

For free-text questions use options [] and recommended null. Store the
exact question and full options before showing them to the user. Set
DISCOVERY.md's optional `- Question ID: Q-001` and exact Open question.
Write the answer immediately on receipt; if interrupted before applying,
resume with the answer from the journal, not another question.
Update all canonical requirements, history and coverage before appending
applied. Disposition may be agreed, proposed, deferred, excluded, or
clarification. Include the affected PS IDs for substantive decisions;
clarification may have no IDs but needs a reason. One answer can affect
multiple areas. For an explicit skip, record the deferred or excluded
requirement and reason. A withdrawal is only for an unanswered question.
If persistence fails, preserve the answer visibly and use shared recovery;
verify the repaired transaction before continuing, otherwise stop.

Use the same validator with `--decision <decision key or Q-ID>` to retrieve
the latest settled answer (including explicit revisions) and requirement
references, including from other skills. Use `--before-question` on a
new pending question to reject a missing stable key or unapplied answer.
Read the current requirement before treating a historical answer as current.
Run `bun <pm-specify skill>/scripts/journal.ts --root .` after each
transaction and before the next question; pass --pm-root for custom roots.
Exit 0 means consistent state, 1 invalid journal, 2 unapplied answer.
It reports open and unapplied events, validates options, references and
sequence, and refuses to treat an unapplied answer as complete. Earlier
events are append-only: never edit, reorder or relabel a recorded question,
answer or applied decision, and when the journal is committed the check
compares it with the committed file and refuses the rewrite itself. PM lint
also checks the journal and checkpoint. A pending answer is a recoverable
state; never ask another question until its application is complete.
On application set Open question and Question ID to none, or record the
next question atomically before presenting it. For managed projects use
configured PM commits; standalone writes need no Git. Validate both
product and journal; re-read persisted state before presenting the question.

## Meaningful change, not an append-only specification

For corrections, capture old and new meaning, affected PS IDs, affected
chapters, conflicting assumptions, dependencies, horizon and consequences.
For example, a later exclusion of inventory tracking may change earlier
procurement, orchestration, and technical designs; it must not coexist
as contradictory authoritative wording. Run product impact and semantic
cross-area review, update canonical text and affected references in that
turn, and preserve historic decisions as history. Reconcile newly added
personas and entitlements across affected areas. A cross-cutting principle
belongs in one canonical requirement with linked dependents.
Do not expand scope as a result of an agent suggestion. Evidence, law,
standards and safety constraints require provenance, date, applicable
jurisdiction, uncertainty and re-evaluation triggers when relevant.
Use research questions rather than unsupported assertions.

## Close, transfer, or import

Before a baseline, inspect every coverage row, disposition and unresolved
contradiction. The journal must have no pending or unapplied question for
the approved scope. Review accepted versus deferred/excluded requirements
and any open research; record what the baseline does not cover. Show a
crosswalk from decision IDs to canonical requirements and a summary of
changes since the previous baseline. Only explicit approval fixes a
baseline. A baseline is not a roadmap or release claim.

For imported multi-chapter documents, preserve source links/section IDs,
explicit later supersessions, numerical values and scope caveats; review
contradictions without assuming chronological precedence unless the user
or source says so. Never invent a decision event for missing chat history.
For long sessions resume from the current area, journal summary and
coverage, not the entire transcript or all chapters. Read other areas
only when affected. State what remains undecided.
