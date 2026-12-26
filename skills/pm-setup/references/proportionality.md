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

Maintenance runs on the branch the repository is already on, with or without a

## Maintenance during an active workflow

An active item is context to preserve, not a prohibition. When the user asks for
maintenance while a workflow is active:

1. Read `NOW.md`, the branch, and the working tree, including staged, unstaged
   and untracked paths.
2. Identify the requested operation and the files it will write.
3. Decide whether it is independent: no file the user has uncommitted changes
   in, no dependency on the active item's design, plan or uncommitted code.
4. Build, run and validate the maintenance alone. Commit it only when the
   commit policy or the user asks; never stage or commit the active item's
   files, and never commit a maintenance change together with unrelated work.
5. Leave `NOW.md`, the item's plan, its checkpoint, its resume action and its
   existing commits exactly as they were.
6. Report what changed and, when the user asked to continue, return to the
   active workflow at its recorded step in the same turn.

Do not ask the user to finish, park or abandon the active item first. Only a
genuine conflict, a safety gate, a missing permission or a real technical
dependency stops the work; say which one it is and name the smallest
intervention that would resolve it. A checkpoint, pause or `push` onto the
suspension stack is available when the maintenance is genuinely entangled with
the active work, not by default.

Maintenance runs where the repository already is: no branch switch, no `main`,
no checkout. An existing roadmap item that describes this maintenance is not
claimed and is not a second active item: when its `Done when` is met, close it
with `pm-item done <ID>` and leave `NOW.md` alone. Never answer "do this now"
with a question about which item to pause.

"Do R-044 now" for such an item means running the maintenance on the current
branch: not `pm-next`, no claim, no feature branch, no branch switch, and no
`NOW.md` write. A dirty tree does not block it; only a file the operation
itself writes does. Close the item with `pm-item done <ID>` when its
`Done when` is met, and say what remains if it is not.

## Immediate execution intent

"Do this now", "fix it", "upgrade it", "apply it", "make it work",
"implement this", "proceed", "go" authorise the operation itself. Do it if it is
safe and permitted, then report the result. Never turn that intent into a
roadmap item, an inbox file, a recommendation for later, a new planning
conversation, or a request for the user to run something.

Ask only where the answer is not evident, the operation is destructive, a real
permission or credential is missing, or a material product decision is
unresolved. Never present an internal rule as a safety requirement.

A request to record future work ("add it to the roadmap", "park this", "note it
for later") is the opposite: write the record and do not start the work.

## Continue into validation

A skill ends when the requested outcome is validated, not when its own step is
finished. A migration continues into its compatibility checks; an export change
continues into the schema and docs-site check; a dependency update continues into
the tests and build it affects; an implementation continues into verification; a
failed verification continues into investigation and correction within the
authority already given. Stop when the outcome is complete, when a genuine
blocker remains, or where the user asked to go one step at a time.

roadmap item, a milestone, a vision association, an active item, a plan, a
clean tree or a feature branch. It writes only the files its own operation
touches, validates them, and reports what it did.

These are maintenance: updating a dependency or a lockfile, regenerating derived
artefacts, repairing a script or CI configuration, refreshing installed
pm-skills (`migration.md`), moving a docs site to a compatible
`@purview-dev/pm-docs-site` release, correcting documentation, and fixing an
unrelated defect the user names.

These are not, and keep the lifecycle: a new product capability, a new view or
module in a docs site, a new specification chapter, a new architecture decision,
and anything that changes what the product does.
