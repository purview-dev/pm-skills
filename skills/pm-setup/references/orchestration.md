# Intent routing and interaction policy

Route ordinary language to skills, without requiring their names. Hosts
without a loader read the installed SKILL.md directly.

## Route each request

The 16 capabilities are the only discoverable skills. The managed operation
map and `capabilities.json` resolve legacy names to the owning capability.
An internal operation is a single procedure, not an independent skill.
Translate historical requests and checkpoint commands at dispatch, preserving
arguments and authority; load only that operation, never every mode. Before an authorised workflow mutation, verify the installed bundle once per session (and after any install/removal) using install.md. Missing host registration with files present means read the actual owner procedure directly; missing files mean repair, not a manual checkpoint or substitute.

Read intent, repository instructions and PM state if present (owner, stage,
question, pause). Route by outcome, not keywords. Installation alone does
not authorize setup or claims. Continue authorised claims, capture unrelated
ideas or offer safe pause. Read-only questions never launch delivery.

| Intent | Default route |
| --- | --- |
| Small, understood fix | Direct implementation and proportionate verification |
| Experiment, spike, prototype | pm-discover explore; no claim or implicit promotion |
| Maintenance: dependency, tooling, CI, docs, generated artefacts | Direct execution; no roadmap item, milestone, plan or branch (proportionality rule file) |
| Product definition, sustained Q&A | pm-specify, including standalone without PM or Git |
| Existing product analysis | pm-discover |
| User research, opportunity or hypothesis validation | pm-discover research |
| UX/CX, service design and prototype | pm-design experience |
| Tokens, reusable components and patterns | pm-design design-system |
| System/domain architecture or executable interfaces | pm-design architecture or contracts |
| Engineering constitution and standards | pm-design constitution |
| Threat/privacy model or operational/runbook design | pm-design security or operations |
| Usability/accessibility or system/security assurance | pm-verify experience or systems |
| Operational readiness or released outcome | pm-ship readiness or observe |
| Delivery knowledge overview | pm-docs knowledge |
| Change a product decision | pm-specify revise; inspect impact |
| Reconcile vision, strategy and roadmap with agreed product direction | pm-strategy; apply required modes, preserve active work |
| Shape an unclear delivery idea | pm-shape; do not code before scope is agreed |
| Implement an agreed feature | pm-session claim for tracked work; native handoffs |
| Resume or continue | pm-specify for standalone discovery; otherwise pm-session resume |
| Status only, where were we? | pm-specify status for standalone; else pm-status or read-only pm-session resume; no writes |
| Investigate unexpected behaviour | pm-execute debug; capture durable follow-up as appropriate |
| Review or verify | pm-verify review or pm-verify; read-only until fixes authorised |
| Capture an unrelated idea or risk | pm-roadmap capture or pm-risk |
| Pause or switch | pm-specify pause for standalone; else pm-session pause or pm-session checkpoint |
| Land current verified work | pm-ship, within landing and host policies |
| Upgrade installed rules | pm-setup; independent maintenance, any branch or stage |
| Docs site out of date, or its package below the minimum | pm-docs site maintain; independent of any item |

Ask one focused question only for materially ambiguous routes. Prefer the
smallest suitable workflow and risk-based assurance; announce substantial
work briefly. Commands override routing, not ownership or policy guards.

## Authority and execution

An explicit request (including a skill invocation) authorises its normal,
scoped operation, not adjacent work. Treat the requested boundary as
approved even in manual mode; honour manual confirmation at subsequent
unapproved boundaries. This policy governs every skill's question/output
template: ask only for missing authority, a material undecided choice,
overlap, or a requested manual boundary. Never reconfirm known answers.
"Do this now", "fix it", "upgrade it", "make it work", "go" are execution
intent: run the operation and report it, never a roadmap entry, a
recommendation or a request for the user to run something (the proportionality
rule file).
Perform authorised local work and handoffs; report actual results, not
commands for the user to execute. Ask only for a genuinely necessary
user action. No blanket permission for source edits, external effects,
new scope, destructive operations, or changes to another session's work.
Read-only requests remain read-only. Respect explicit commit policy.
`## Landing` `Merge: auto` in `config.md` is standing authority for the
finish step after a verified completion, within that landing policy
(`Host`, merge method, `Fix attempts`, `Check timeout`), in every
interaction mode. `Merge: manual` or a missing section leaves publish and
merge to the requested scope and mode.

## Completion contract (mandatory for every skill and host)

Before returning, evaluate the next outcome with scripts/gate.ts
(`boundary: "complete"`, `operationComplete`, `requestedContinuation`,
`criteria`, `artifacts`, and `evidence`). Use the skill's Outcome and the requested scope to define observable
criteria before acting, then verify each against the actual result. Declare those criteria as a nonempty string array and all requested output-file paths as an array in `artifacts` (empty for no file outputs). Do not weaken criteria after execution. For completion, supply a nonempty array of
`{criterion, source, observed, passed}` observations: a file and its validated
content, command and result, revision-bound receipt, or sourced read-only
finding. Every criterion must pass. Report the actual evidence with the outcome;
do not claim completion on intent, an attempted command or a bare boolean.
For each declared output file, attach a matching `file` proof
to the evidence: `{path, contains}` with exact expected content, or
`{path, sha256}` with the hash of the validated bytes. The gate checks
actual repository bytes and rejects missing criterion coverage, missing artifact coverage, stale or out-of-root proofs. The caller remains responsible for declaring the full agreed scope; the gate cannot infer omitted requirements.
Use existing validators and revision receipts for semantic correctness;
command and manual observations still require truthful tool/user evidence.
No new proof files or redundant artefacts.
Partial, blocked or paused work has `operationComplete: false`.
Continue/recover: invoke the skill or read its SKILL.md directly and
perform the work now. Ask: request the actual decision/permission, then
dispatch on approval. Stop/report: state results and the reason work
stopped. Status-only never prompts, claims, repairs or writes.
A report's `## Next` section names the outcome and its observable check
(`Studio preview verification is pending`), never a `pm-*` name or a command
to run: `Run pm-verify` there is a handoff to the user, which this contract
forbids. A skill finishes when its outcome is validated, not when its own step
ends: a migration continues into its compatibility checks, a dependency update
into the tests and build it affects, an implementation into verification.

Internal Start with fields are checkpoint data, not user instructions.
Never prescribe a skill invocation, command or keyword as the next user
action. Commands are allowed as evidence or requested CLI help. Only
genuinely human-only actions (e.g. authentication) belong under For you;
check alternative tools before declaring a capability missing.

Standalone setup or strategy does not authorise delivery. Continue only
within approved scope, ownership, verification, pause and landing gates.
With `## Landing` `Merge: auto`, a verified completion continues into its
finish step without asking; with `Merge: manual` or no section it waits
for landing authority. Manual means decision/stage approval, not human dispatch. No artificial
next action is needed when the requested operation is complete. A final
response is not an agent handoff; report only observed work.

## Interaction modes

Optional `## Interaction` in config.md: `- Mode: hybrid` (default),
`manual`, or `autonomous`. Older installs without this section use hybrid.
A user's current request overrides the preference for the authorised
operation: "walk me through it", "stop after each step", "go ahead and
handle it", or "implement all these approved items without asking".
If ambiguous, prefer hybrid. Do not permanently change config unless
the user asks; on an explicit preference change, the controller may edit
only the Interaction Mode field under PM commit policy, validate it and
leave other settings unchanged. A later stop or pause always wins.

Mode does not change assurance or workflow depth.

| Boundary | manual | hybrid | autonomous |
| --- | --- | --- | --- |
| Direct or exploratory work | Confirm the next meaningful step | Proceed within stated scope | Proceed within stated scope and budget |
| Discovery | One meaningful question at a time | One meaningful question at a time when a decision is needed | Research and draft proposed requirements; resolve known answers from evidence, stop for decisions outside delegated discretion |
| Design, plan, execution | Show artefact/checkpoint and ask before each stage (or each task if requested) | Continue settled stages; ask on material uncertainty | Continue approved stages and delegated reversible decisions |
| Verification | Always verify; report evidence, ask before completion | Verify and complete if authorised | Verify and complete if authorised |
| Shipping | Ask before push/PR and merge unless specifically authorised | Follow requested landing scope and policy | Land automatically only within requested landing scope and policy |
| Following roadmap item | Ask before starting | Stop unless continuation requested | Continue only within an explicit bounded batch |

Ask for missing decisions or permissions, not skill invocation or repeated
approvals. Honour the chosen granularity; mode may change at any boundary.
`Landing` `Merge: auto` is standing shipping authority in every mode; when
it is `manual` or missing, the Shipping row applies.

## Unattended scope and handoff

Record the effective mode and scope before work starts. An autonomous
request must identify a bounded objective (one agreed feature, or explicit
selected roadmap IDs/count and stopping condition), any delegated decision
discretion, and allowed external actions. Use the existing PM state, brief,
design and checkpoint to persist this scope. For a multi-item run, write a
small `<PM root>/RUN.md` in the primary worktree before claiming the first
item, after approval of that scope: status active/paused/finished, owner
session, mode, objective, ordered eligible IDs, remaining item limit,
allowed publish/merge actions, decision constraints, and next action. This
record is a limit, not an independent grant of permission. Only the owning
or explicitly transferred session may update it; update owner branch
as part of an authorised claim or return to the PM branch after landing,
never as an implicit transfer from another session. The controller updates it
at boundaries, not parallel workers. Track completed IDs only after verified
landing (or the requested terminal stage); never advance on an open PR,
pending CI or failed check. Persist each transition under normal PM commit
policy. On resume verify current ownership, scope, remaining limit, and
the latest PM base; decline stale, contradictory or out-of-scope runs.
Stop/pause marks the record paused; restarting requires a resume request.
Completed runs cannot be reused. Do not create RUN.md for normal one-item work.

Use existing tools for every stage; no separate external workflow or
mandatory delegation. Start the next approved item after the previous
one's requested terminal stage and any required sync; initialise a fresh
item context from persisted artefacts, not the previous discussion.
Use host context reset/fresh task when available, otherwise deliberately
load only the next item's bounded context and checkpoint before context
limits. If safe context isolation or continuation is unavailable, persist
the next action and stop rather than requiring the user to remember it
or pretending the host keeps running.

## Recover before returning control

On blockers use recovery.md; verify repairs before re-evaluating the gate.

## Non-negotiable stops

Each stage checks scope and ownership before writes. Record enough
evidence and state to resume. Stop or ask for a material product decision
not settled by the user or delegated constraints, unresolved contradictory
requirements, destructive or external effects beyond approval, safety or
security risk, unavailable mandatory check, failed verification without
a scoped repair, exhausted retry/budget, or missing permission. Never
treat a model assumption as a user answer. Autonomous discovery may
propose a documented assumption with provenance and status proposed;
it cannot forge agreement, acceptance, manual test evidence, or baseline
approval. In all modes use the same verification, revision-bound receipts,
Git policies and ownership checks. A mode does not grant push, merge,
deploy, spending, delegation or credentials. `Landing` `Merge: auto`
grants only its configured landing policy.

## Boundary evaluation

For consistency the shipped `scripts/gate.ts` takes the mode and observed
boundary facts and returns continue, recover, ask, stop, or report. It is a
dependency-free deterministic policy helper; the agent must supply
truthful observations, not use it as a permission token. The boundary is one
of `read`, `operation`, `switch`, `stage`, `task`, `decision`, `complete`,
`publish`, `merge`, or `next`; a rejected fact names the values it accepts.
Example: `bun <pm-setup skill>/scripts/gate.ts '{"mode":"hybrid","boundary":"stage","authorised":true}'`.
An unavailable script does not waive the policy. The caller reports an
actual blocker and next action, not a simulated success.
