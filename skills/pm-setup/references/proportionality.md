# Proportionate work

Read when classifying a request, when a request is maintenance of the
repository or the framework rather than product development, or when work is
requested during an active workflow. Every skill applies it before its own
guards; a narrower guard in a skill never widens or narrows this file.

## Classify the work

Infer the class from the request and the repository. Never ask the user to name
a class, never store one, and never add a field, label, ticket type or state
machine for it.

| Class | Examples | Process |
| --- | --- | --- |
| Exploratory | prototype, spike, proof of concept | lightweight and iterative; no PM state |
| Product development | a feature, capability or requirement | proportionate specification, then the lifecycle |
| Architecture | a structural or technology decision | design, an ADR through `pm-adr`, validation |
| Defect | a bug or regression | investigate, correct, add the regression test |
| Maintenance | dependency and tool upgrade, configuration, generated artefacts, tooling repair | direct execution, validated |
| Framework maintenance | pm-skills update, migration, export schema or docs-site compatibility | this file and `migration.md`, independent of product work |
| Documentation | a correction or improvement | direct execution |
| Operational | CI, deployment, infrastructure | risk-based validation |
| Emergency | critical defect, security vulnerability, broken tooling | expedited; keep the safety and verification gates |

The class picks the amount of process. It never adds ceremony: the same skills
do the work, and several classes are handled without invoking one.

## Proportionality

Process follows complexity, risk, reversibility, architectural and product
impact, dependencies, the user's stated preference and the repository's own
conventions. Size alone does not decide risk: a one-line dependency bump can be
riskier than a long documentation change, and the reverse.

A ten-minute job is not a delivery. None of these is required unless the class
or the risk genuinely calls for it: a roadmap item, a product requirement, a
`V` line, a milestone, a brief, a design, a plan, a feature branch, a pull
request. The mechanisms remain available when they are justified; they are not
a toll on every change.

A change to source that a test, build or the user's own check can verify in one
step is a direct change: make it, run the check, report the result.

## Maintenance does not need PM state

Run maintenance on the current branch, with or without an active item.
No new roadmap item, branch, milestone, brief, specification or plan.
Dependency/tooling updates, generated files, configuration, CI, docs and
unrelated defects are maintenance; new capabilities and architecture
decisions retain the proportionate lifecycle.

During an active workflow, inspect NOW.md and the working tree; identify the
maintenance paths. If independent, perform and verify the work, preserve
the existing claim, checkpoint, index and unrelated edits. Commit only
under existing policy or explicit request. If it genuinely overlaps active
work or foreign ownership, stop at the smallest actual conflict; never
require a pause or branch switch merely for maintenance.

If a roadmap item already represents the maintenance, do not claim it:
close it with pm-item done only after its Done when is verified. When the
user requested continuation, resume the active item in the same turn.

## Immediate execution intent

Follow orchestration.md: explicit execution intent means make the change
now, verify it and report the result. Future-work intent means record it
without implementing. Do not convert one into the other.

## Continue into validation

A skill ends when the requested outcome is validated, not when its own step is
finished. A migration continues into its compatibility checks; an export change
continues into the schema and docs-site check; a dependency update continues into
the tests and build it affects; an implementation continues into verification; a
failed verification continues into investigation and correction within the
authority already given. Stop when the outcome is complete, when a genuine
blocker remains, or where the user asked to go one step at a time.
