# Native product and engineering lifecycle

pm-skills has no mandatory external development workflow. Use the
smallest appropriate workflow, not a compulsory roadmap for every task.

| Intent | Path |
| --- | --- |
| Small understood fix | Direct → pm-test or relevant check |
| Experiment | pm-explore → evidence → explicit promotion |
| Product discovery | pm-specify → pm-analyse → baseline (optional) |
| Tracked feature | pm-next → pm-design → pm-plan → pm-execute → pm-verify → pm-checkpoint → pm-ship |
| Defect | pm-debug → regression evidence → fix |
| Review | pm-code-review review/request/respond |
| Optional parallel work | pm-delegate, pm-worktree |
| Workflow problem | pm-help diagnose-session |
| Improve the skills | pm-skill |

## The complete discovery journey

The extended CookBook-style product discovery exposed a fundamental
problem: an agent can ask many useful questions without maintaining a
current, coherent specification. A repository must remember answers,
not just its roadmap. The new protocol requires the following:

- Product-specific coverage, flexible chapter boundaries and durable IDs.
- One decision at a time, exact questions/options before asking, terse
  responses and hybrid answers preserved verbatim (with redactions).
- Answer recorded before it is applied; canonical requirements and
  affected chapters updated before asking the next question.
- Corrections and later exclusions supersede earlier wording; history and
  provenance are retained. New personas affect relevant earlier chapters.
- Cross-cutting policies, conditional entitlements, contextual behaviour,
  research provenance, regional constraints, safety, optional UX,
  v1/future scope and engineering/operational decisions remain linked.
- Pause and resume using the durable journal, not conversation memory.
- An explicit, scoped baseline, not automatic backlog generation.

The discovery invariant tests process 120 decisions across 20 areas.
The opt-in multi-session evaluation tests a synthetic product with the
same failure patterns, without distributing the original private documents.
The product book is Markdown; the journal is an append-only Markdown
document with machine-readable events. The generated site does not expose
raw answers from the journal.

## Engineering assurance

pm-test uses test-first and regression evidence when suitable, with
risk-appropriate alternatives. pm-code-review checks both specification
compliance and code quality; major or blocking findings must be resolved.
pm-delegate provides bounded parallel work with a single-agent fallback.
pm-worktree requires permission for creation/removal and preserves dirty
or unmerged work. pm-debug establishes root cause before a material fix.

Rules 26 gate tracked completion and shipping with a revision-bound receipt.
A PM-only completion commit can carry the receipt without changing the
implementation. A source change or failure requires new verification and
review; product evidence must match the current requirement and revision.
Host auto-merge is not enabled by strict shipping, which pins the verified
PR head. Required CI and human review still apply.

## Evidence of coverage

The native workflow includes capability and activation guidance,
deterministic guards, unit tests and opt-in real-agent evaluations. Passing
unit tests shows the guards behave as implemented, not that every model
will obey the interview, routing or review instructions. Run the
behavioural scenarios for each supported agent/model before declaring
behavioural parity or making a stable release. See
[evaluations](../../../evaluations/README.md) for the local adapter protocol.
