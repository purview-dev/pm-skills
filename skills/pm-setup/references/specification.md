# Product specification

Optional PM state, created by pm-specify. Product decisions are durable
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
- Session: the owning branch/worktree
- Area: the current area path or none
- Open question: exact outstanding question or none
- Next action: specific action

Store options, the recommendation, and the last recorded answer under
separate headings as needed. Write the question before asking; write each
answer and affected requirements before advancing. Keep paused discovery
unless the user explicitly concludes it; completing a session is not a
product baseline. An explicit resume may transfer ownership after verifying
there is no conflicting session. Do not create an item claim for discovery.

## Baselines and delivery

A baseline is a dated index revision approved for a named scope and horizon,
with unresolved decisions explicitly listed. Never claim completeness across
the whole product because one area is reviewed. Git history is the audit
trail; use the regular PM commit procedure. Product requirements stay in
Markdown; the delivery export and docs site do not yet render this optional
product book. Link PS IDs from briefs, item Done when checks and delivery
specs; track verification against the approved wording. A changed requirement
requires impact review of affected briefs, roadmap, designs, tests and
released behaviour, not automatic code or roadmap edits.
