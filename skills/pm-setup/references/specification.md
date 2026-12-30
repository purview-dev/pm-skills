# Product specification

Optional standalone or managed PM state, created by pm-specify. Product decisions are durable
requirements, distinct from strategy (sequencing), ADRs (technical choices),
and delivery designs/plans (implementation). Existing installations do not
need to create these files unless they use product discovery.

## Index and areas

- `SPECIFICATION.md`: product purpose, scope, horizons, coverage and
  explicit exclusions; links to every area in `specification/`, with each
  area's status (unexplored, in progress, reviewed, deferred).
- `specification/<topic>.md`: one coherent area, with an H1 and H2
  requirements headed `PS-NNN Title` (at least three digits). Allocate IDs
  across all areas; never reuse an ID, even after supersession.
- Each requirement has exactly one `- Status: agreed | proposed | deferred |
  excluded | superseded` (choose one), and a nonempty `- Requirement:` field.
  Include rationale, source (user answer, imported path/section, evidence
  or assumption), applicability, horizon and observable acceptance examples
  as appropriate. Keep precise numerical values, exceptions and qualifiers.
  Explicit exclusions constrain design; proposed and deferred are not
  approved scope. Superseded entries contain `- Replaced by: PS-NNN`.
- Keep history under each requirement (dated answers and changes). Change
  the canonical wording as soon as a revision is agreed; history is evidence,
  never a second active requirement. If meaning changes incompatibly,
  supersede with a new ID and repair affected links; preserve the old entry.
- Shared terminology, constraints and policies belong in one canonical
  area with references from dependent areas. Never duplicate authoritative
  text across multiple areas. If imported text conflicts, record competing
  statements and provenance as unresolved, not a fabricated resolution.
- Preserve original documents in their existing paths; migration is
  additive until the user explicitly authorises consolidation.

## Discovery checkpoint

`specification/DISCOVERY.md` has an H1 and the following fields:

- Status: active | paused | complete (choose one)
- Session: the owning branch/worktree (managed) or `standalone` for a book without Git — one constant, never the agent's own session id
- Area: the current area path or none
- Open question: exact outstanding question or none
- Next action: specific action

New discovery records a durable interview journal as `specification/DISCOVERY-JOURNAL.md`. See the durable discovery protocol in pm-specify. The journal is history, not normative requirements; exclude it from areas and exports.

Store options, the recommendation, and the last recorded answer under
separate headings as needed. Write the question before asking; write each
answer and affected requirements before advancing. Keep paused discovery
unless the user explicitly concludes it; completing a session is not a
product baseline. An explicit resume may transfer ownership after verifying
there is no conflicting session. Do not create an item claim for discovery.

## Baselines and delivery

A baseline is a dated index revision approved for a named scope and horizon,
with unresolved decisions explicitly listed. Never claim completeness across
the whole product because one area is reviewed. In managed projects Git
history is the audit trail; use regular PM commits. Standalone books retain
the journal and dated baseline history without requiring Git. Product requirements stay in Markdown; pm-export projects the optional
product book and its evidence, and the docs site renders it. Link PS IDs from briefs, item Done when checks and delivery
specs; track verification against the approved wording. A changed requirement
requires impact review of affected briefs, roadmap, designs, tests and
released behaviour, not automatic code or roadmap edits.

## Traceability and evidence (version 26)

Version 25 product books remain valid. For new or revised requirements
capture these additional fields when applicable:

- Source: named user answer or evidence path
- Horizon: named release or later
- Dependencies: PS-001, PS-002 (or none)
- Delivery items: R-001, R-002 (or none)
- Acceptance: AC-001 | property | An observable invariant
- Acceptance: AC-002 | manual | An observable user experience

Acceptance IDs are local to a requirement; use PS-NNN/AC-NNN in tests and
receipts. Methods: unit, property, contract, integration, architecture,
e2e, security, manual, other. Do not reuse a criterion ID for a different
meaning. Every assigned item must verify the criteria it delivers; if
different items implement independent criteria, split the requirement into
smaller linked requirements. Do not require every backlog idea to have tests.

`specification/EVIDENCE.md` is an optional append-only evidence ledger,
edited by the owning session under normal PM commit rules. Use an H1
followed by evidence bullets, ordered oldest to newest:

- Evidence: PS-001/AC-001 | R-001 | verified | fingerprint | revision | evidence reference | none

Outcome is implemented, verified, failed or released. The revision is a
7–64 character hexadecimal Git commit ID. Use a full commit ID when available. Use the exact SHA-256
fingerprint from the product tool and a source revision/commit, explicit
command and outcome or artefact path. A released outcome requires a real
release identifier instead of none, and a preceding verified receipt for
the same revision. A later failure overrides a prior
passing record for the same criterion; a changed requirement fingerprint
invalidates earlier evidence without erasing it. The fingerprint covers
all canonical text before the optional third-level History heading and
the current transitive prerequisites, so conditions and dependencies are
not lost. History is not normative text. Only agreed requirements
can be counted as planned/implemented/verified/released. Verification is
not release. Do not infer any of them from a completed roadmap item.

`bun <pm-specify skill>/scripts/product.ts status|analyse|next-id|impact
PS-NNN|gate R-NNN` provides a read-only product view, deterministic findings,
next ID, transitive dependents, and completion gate respectively. Use
context R-NNN for a bounded dependency packet, and diff --against PM_DIR
for additions, removals, changed fingerprints and metadata differences. Status
reports recorded evidence, not proof that commands ran. Use pm-analyse for
semantic judgement and pm-verify for observed implementation evidence.
