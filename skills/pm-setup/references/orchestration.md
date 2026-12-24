# Intent routing and interaction policy

The managed rules route ordinary language to native skills. The user
never needs to know a skill or command name. A host with no skill loader
reads the relevant installed SKILL.md and follows it directly. Commands
are optional aliases, not prerequisites.

## Route each request

Read the user's latest intent, repository instructions and relevant PM
state (if present), including active owner, stage, discovery question and
pause. Use the requested outcome, not keywords alone. Do not initialise
PM state or claim work solely because the repository has pm-skills.
If there is an active claim, continue its authorised work, capture
unrelated ideas, or offer a safe pause for a requested new operation.
Read-only questions do not interrupt or launch a delivery workflow.

| Intent | Default route |
| --- | --- |
| Small, understood fix | Direct implementation and proportionate verification |
| Experiment, spike, prototype | pm-explore; no claim or implicit promotion |
| Product definition, sustained Q&A | pm-specify; lean pm-init if needed and authorised |
| Existing product analysis | pm-discover |
| Change a product decision | pm-specify revise; inspect impact |
| Shape an unclear delivery idea | pm-shape; do not code before scope is agreed |
| Implement an agreed feature | pm-next for tracked work; native handoffs |
| Resume or continue | pm-resume; diagnose drift with pm-rejoin |
| Status only, where were we? | pm-status or read-only pm-resume inspection; do not consume pauses or trigger writes |
| Investigate unexpected behaviour | pm-debug; capture durable follow-up as appropriate |
| Review or verify | pm-code-review or pm-verify; read-only until fixes authorised |
| Capture an unrelated idea or risk | pm-park or pm-risk |
| Pause or switch | pm-pause or pm-checkpoint; preserve exact next action |
| Land current verified work | pm-ship, within landing and host policies |
| Upgrade installed rules | pm-setup; migration at a safe boundary |

If two materially different routes remain plausible, ask one focused
question. Do not ask the user to pick a skill when the intent is clear.
Prefer the smallest appropriate workflow and adjust the assurance profile
to risk. Announce a substantial route in a short sentence; do not display
an internal skill chain unless helpful. Explicit commands override routing
but not ownership, approval, Git or verification guards.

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

Mode is independent of workflow depth and assurance. Manual is not
forced full ceremony; autonomous is not permission to weaken checks.

| Boundary | manual | hybrid | autonomous |
| --- | --- | --- | --- |
| Direct or exploratory work | Confirm the next meaningful step | Proceed within stated scope | Proceed within stated scope and budget |
| Discovery | One meaningful question at a time | One meaningful question at a time when a decision is needed | Research and draft proposed requirements; resolve known answers from evidence, stop for decisions outside delegated discretion |
| Design, plan, execution | Show artefact/checkpoint and ask before each stage (or each task if requested) | Continue settled stages; ask on material uncertainty | Continue approved stages and delegated reversible decisions |
| Verification | Always verify; report evidence, ask before completion | Verify and complete if authorised | Verify and complete if authorised |
| Shipping | Ask before push/PR and merge unless specifically authorised | Follow requested landing scope and policy | Land automatically only within requested landing scope and policy |
| Following roadmap item | Ask before starting | Stop unless continuation requested | Continue only within an explicit bounded batch |

Never ask merely to invoke the next skill. Ask for missing decisions or
permissions. A manual stage approval is not a request to reapprove every
known fact; obey the user's chosen granularity. A user may switch mode at
any boundary, including between discovery and implementation.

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
deploy, spending, delegation or credentials.

## Boundary evaluation

For consistency the shipped `scripts/gate.ts` takes the mode and observed
boundary facts and returns continue, recover, ask, stop, or report. It is a
dependency-free deterministic policy helper; the agent must supply
truthful observations, not use it as a permission token. Example:
`bun <pm-setup skill>/scripts/gate.ts '{"mode":"hybrid","boundary":"stage","authorised":true}'`.
An unavailable script does not waive the policy. The caller reports an
actual blocker and next action, not a simulated success.
