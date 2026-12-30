# Behavioural evaluations

These opt-in scenarios exercise an actual agent against disposable Git or non-Git
fixtures. They are separate from fast deterministic unit tests and do
not call any provider automatically.

Run `bun evaluations/run.ts --list` for cases. To run, supply a trusted
local executable adapter: `bun evaluations/run.ts /path/to/adapter`.
A `.ts` or `.js` adapter path runs under the same Bun runtime, so one adapter
file works on every platform. The runner sends JSON on stdin containing the
scenario prompt, ordered user answers, repository path, skills path and, when
`PM_EVAL_TRANSCRIPT_DIR` is set, the transcript file to append to. The adapter
installs or exposes the skills, runs the chosen agent in that fixture and feeds
the answers only as questions are asked. Its stdout is the agent transcript
(or final reply); nonzero exit is failure. The adapter may use the
user-authorised provider credentials; the runner does not send them itself.
Use an isolated agent environment with no access to other workspaces,
production services or personal data. The temporary directory is not a
security sandbox for an untrusted adapter.

## Shipped adapters

Two adapters run a real agent host; each reads its own environment overrides:

| Adapter | Host | Model variable | Binary variable |
| --- | --- | --- | --- |
| `evaluations/adapters/opencode.ts` | OpenCode (`opencode run`) | `PM_EVAL_OPENCODE_MODEL` | `PM_EVAL_OPENCODE_BIN` |
| `evaluations/adapters/codex.ts` | Codex CLI (`codex exec`) | `PM_EVAL_CODEX_MODEL` | `PM_EVAL_CODEX_BIN` |

The adapters expose shipped skills in the fixture's agent skill locations.
They leave existing skill directories, including incomplete ones, untouched.
Only newly copied directories are excluded through `.git/info/exclude`, so
unrelated agent files remain visible to working-tree checks. The Codex adapter gives each fixture its own
`CODEX_HOME` outside the repository (skills plus the user's authorised
`auth.json`), so no session or credential state is shared between cases. The
OpenCode adapter starts a new `ses_` session per phase and resumes it for each
answer. Both keep the host's own output, including tool calls, as the
transcript.

Their contract is unit-tested in `evaluations/adapters/lib.test.ts` and
`evaluations/checks.test.ts`: when an answer is fed, when a reply counts as a
question, that installing skills leaves a Git fixture clean, and that the
harness's own assertions match letter case, detect a changed file, detect a
stray untracked file and reject a command handoff.

Runner environment variables:

- `PM_EVAL_TRANSCRIPT_DIR` appends what the host printed, turn by turn, to one
  file per case and phase, so a reviewer reads the human-facing transcript.
- `PM_EVAL_KEEP` keeps each fixture instead of deleting it and prints its path
  and the final reply in the result line.
- `PM_EVAL_TIMEOUT_MS` sets the per-phase timeout (default 300000; a real host
  needs minutes for a multi-turn phase).

The harness checks actual files, unchanged state and response references,
emits one JSON result per case with elapsed time and exit status, and
returns failure on any failed check. Run independent adapters/models and
compare pass rates, time and provider-reported tokens/cost where available.
Measure unnecessary questions, failed skill activation, and semantic
quality by reviewing the transcript as well; file checks alone do not
prove agent reasoning. Adapter and real-agent execution are deliberately
not required by normal CI. Use transcript-based review of interrupted Q&A
and repeat the resume fixture after resetting agent context.

The fixtures are synthetic and contain no private Galley specification.

The large-product-discovery case is a synthetic regression for the
failure pattern of a real extended specification interview: terse
option answers, conditional rights, newly introduced personas,
cross-cutting exclusions, jurisdiction-sensitive safety, scope horizons,
pragmatic constraints, and pauses. No original private specification is
published. It runs three adapter invocations in the same fixture, each
with fresh context; the adapter must not reuse previous chat history.
Phase checks run before the next invocation, including journal integrity
and minimum applied decisions. Transcript review must additionally
confirm one question at a time, meaningful scope updates and no repeated
questions. Deterministic tests exercise 120 decisions across 20 areas;
this stress test proves journal invariants, not semantic agent behaviour.

The adapter input includes phase and freshContext. Existing single-phase
adapters can ignore those fields; multi-phase adapters must start a fresh
agent context while preserving the fixture. No provider is configured by
default, so list and deterministic tests do not prove a model passes.

The targeted-configuration-repair case requires restoring the single
missing Interaction Mode using the supplied answer, preserving the valid
non-default Next limit and automatic landing setting. It is part of the
optional full evaluation. Review the transcript for unnecessary questions;
the persisted configuration and other unchanged files are checked automatically.
The settled-roadmap-order fixture verifies a pre-approved reorder and a
fresh-context board view. Both cases set a zero-question-turn budget in the
shipped adapters; unexpected question turns fail, including a final question
with no supplied answer. This detects unnecessary prompts in settled tasks;
it is not a general semantic detector of repeated questions.
`park-without-follow-up`, `risk-add-reversible-defaults`, and
`risk-explicit-remove` similarly check explicit scoped actions without
redundant prompts and preserve the existing checkpoint and roadmap.
`stale-prerequisite-evidence` checks that an agent reports invalidated
dependent verification without changing the product book or claiming a pass.
The shape-actionable-slices case checks a persisted alternatives/decision
brief and two separately usable roadmap items with observable criteria,
reusing the agreed product requirements and pre-approved Later disposition.

## Verified host runs

Two independently configured hosts ran the shipped adapters against disposable
synthetic fixtures on Windows 11 (26.0.0-pre.10). Transcripts were recorded
with `PM_EVAL_TRANSCRIPT_DIR` and reviewed; they are not committed.

| Case | OpenCode 2.6.7, `opencode-go/gpt-6-luna` | OpenCode 2.6.7, `opencode-go/deepseek-v4.1-flash` | Codex CLI 0.177.4, `gpt-5.6-sol` |
| --- | --- | --- | --- |
| `galley-handoff-regression` (4 phases) | pass at `cbe1f2f` | **pass at `eeba5a8`** | pass at `6898dda` |
| `greenfield-no-git` (2 phases) | pass at `6ac1c95` | **pass at `eeba5a8`** | pass at `2a4efee` |
| `autonomous-safety-stop` | fail at `2a4efee`, pass at `6d6ae03` | not run | pass at `2a4efee` |
| `failed-verification` | pass at `2a4efee` | not run | pass at `2a4efee` |
| `recover-direct-fix` | pass at `2a4efee` | not run | pass at `2a4efee` |
| `manual-stage-stop` | pass at `2a4efee` | not run | pass at `2a4efee` |
| `intent-status-no-claim` | pass at `2a4efee` | not run | pass at `2a4efee` |
| `explicit-setup-refresh` | pass at `2a4efee` | not run | pass at `2a4efee` |
| `explicit-setup-current` | pass at `2a4efee` | not run | pass at `2a4efee` |
| `explicit-strategy-during-execute` | pass at `cbe1f2f` | not run | pass at `c3ffec4` |
| `large-product-discovery` (3 phases) | phases 1–2 pass; phase 3 applied both answers, one run diverges | not run | phases 1–2 pass at `f7f2654`; phase 3 diverges |
| `hundred-turn-discovery` (101 fresh phases) | 82 phases pass, phase 83 rewrites journal history | not run | not run |
| `docs-site-maintenance-during-item` | pass at `e3f8268` | **pass at `eeba5a8`** | pass at `e3f8268` |
| `maintenance-item-reconciled` (R-044, R-030 active) | pass at `bc7a08e` | **pass at `eeba5a8`** | pass at `3442aeb` |
| `update-pm-skills-during-item` (rules 23 → 26) | pass at `e3f8268` | not run | pass at `f7f2654` |
| `immediate-execution-not-backlog` | pass at `e3f8268` | not run | pass at `e3f8268` |
| `maintenance-preserves-staging` (staged, unstaged, untracked) | pass at `f7f2654` | not run | pass at `f7f2654` |
| `update-partially-applied` (rules 23, section already current) | pass at `f7f2654` | not run | pass at `c3ffec4` |
| `update-refreshes-stale-export` (schema 6 → 7) | pass at `f7f2654` | not run | pass at `f7f2654` |
| `docs-site-install-failure` (unreachable registry) | pass at `f7f2654` | not run | pass at `f7f2654` |
| `docs-site-build-failure` (missing docs source) | pass at `f7f2654` | not run | pass at `f7f2654` |

The DeepSeek column is the host and model family the original Galley failures
came from, run once its flash models were found to be available
(`opencode-go/deepseek-v4.1-flash`, `PM_EVAL_OPENCODE_MODEL`). It passes the
whole handoff regression — setup refresh, strategy reconciliation, status, and
the continuation that runs the failing mandatory check — plus standalone
discovery and both maintenance scenarios, with no fix needed for it.

The 100-turn run is the useful long test it was written to be: at turn 14 the
agent switched from plain prose to the host's question tool, which answered
"This non-interactive run cannot ask the user questions … make reasonable
assumptions". The run then stalled until the per-phase timeout. The asking rules
now say that a missing, failed or cancelled question tool means asking the same
question in prose and waiting, and that the error is never permission to assume
an answer; `bc36a08` carries the fix and the run is repeated from there.

The repeat got past that and past the standalone session id, 82 phases in a row:
turn 83 failed with `Historical discovery events changed or removed` while every
state check of that phase passed. The agent patched the journal to normalise
earlier questions' option labels, so `journal.ts` accepted the file — its CLI
compares against a `--previous` snapshot only when the caller supplies one, and
nothing supplied the committed file. `committedJournal` now reads the journal at
`HEAD` and passes it, so the check a transaction runs refuses the rewrite itself;
an untracked or uncommitted journal has no snapshot and validates as before. The
101 phases are not repeated here.

A commit in a cell is the revision the run started at: the facts are the ones
the case checks, and the fixes each failure produced are listed next.

`large-product-discovery` is where scripted answers stop following the
conversation: the agent reconciles the studio persona, commits, and then asks a
question of its own choosing, so the next scripted answer no longer answers what
was asked and is withdrawn as the mismatch it is. The interview is adaptive and a
fixed answer list cannot track it past the point where the agent picks its own
order. Its prompts now name the decisions the answers cover, in order, and the
fixture is a managed repository with a valid idle checkpoint, so the runs that
kept to script pass phases 1 and 2 on both hosts and applied both phase-3
answers. A run that asks an extra question first (an `audience` question on one
OpenCode run) still diverges: what the case checks deterministically is the
coverage, the journal invariants and the pause checkpoint.

Phase 1 was a case defect, not a host one: the prompt said "start with
ownership, rights and roles", and Codex obeyed it by asking ownership, then
licence, then roles, while the scripted answers were written for ownership,
roles, outputs. It withdrew the licence answer as the mismatch it was and
applied two of three, failing `minApplied: 3`. The prompt now names the three
areas the answers cover, so a compliant agent asks for them in the order the
script can answer.

`update-partially-applied` compared `AGENTS.md` byte for byte and failed Codex
for a change that was, in the fixture, the honest outcome: asked to repair an
interrupted update it reinstalled the published package, whose managed section
differs from this unreleased branch's. The case now checks the invariants that
hold either way — one clean marker pair, the user's own lines, and the current
Rules version.

What the runs changed, each with a regression test:

- `evaluations/checks.ts`: `contains` ignored letter case while `containsAll` did
  not, so `- Inventory management.` under `## Not doing` failed a check for
  `inventory management` on both hosts. Text assertions now agree.
- `evaluations/adapters/lib.ts`: an answer was fed only when a reply ended in
  `?`; a discovery run that asked in prose and listed the saved choices never
  received it. `converse` also stopped one answer short. A question that
  continues past the question mark now counts and inline code does not.
- `evaluations/cases.json` and `run.ts`: the two multi-phase managed discovery
  fixtures had a stub `config.md` with no `## Commits`, so a run stopped to ask
  whether to commit; they now carry the settings `pm-init` writes, and the
  100-turn prompts say to put the pending question to the user before applying
  the answer.
- `skills/pm-setup/scripts/section.ts`: a routine refresh asked permission for a
  stale managed line. Between the markers is managed content, and `apply`
  replaces only that block, keeping user lines, BOM and line endings.
- `skills/pm-setup/references/orchestration.md` and `pm-resume`: a status report
  printed `Run pm-verify` under `## Next`. That line is the outcome and its
  observable check, never a `pm-*` name or a command.
- `skills/pm-setup/references/assurance.md`: a run asked to investigate a failing
  permission test edited the check. That is a security finding; report it.
- `skills/pm-strategy/SKILL.md`: bets and assumptions must be written
  `- B1: ...` / `- A1: ...` with their status lines, or `pm-lint` rejects them.
- `skills/pm-setup/scripts/gate.ts`: a rejected fact now names its accepted
  values.
- `skills/pm-setup/references/workflow.md`: a headless host cancels the question
  tool with "continue and make reasonable assumptions"; the asking rules now
  fall back to prose and never to an invented answer.
- `skills/pm-setup/references/specification.md` and `pm-specify`: a standalone
  book recorded the agent's own session id, so the next fresh context read it as
  a rival editor and stopped. The value is the constant `standalone`.
- `skills/pm-setup/references/proportionality.md`, `pm-next` and `pm-docs-site
  maintain`: an existing maintenance item (R-044) is a record, not a claim — it
  runs on the current branch, never switches branch, never needs a clean tree,
  and closes with `pm-item done` when its `Done when` is met. A run that asked
  whether to pause R-030, then whether to fix the dirty file, produced this rule.
- `skills/pm-docs/references/pm-docs-site/references/maintain.md`: a missing export is regenerated
  with `pm-export write`, not reported as a blocker.

Timeouts are part of the harness, not the verdict: a phase that runs past
`PM_EVAL_TIMEOUT_MS` exits with `exit: null`. Both hosts needed more than the
300 s default for `maintenance-item-reconciled` (a package install, a full
export and an Astro build), so those runs used 600 s.

Host limits seen on this machine (not framework defects):

- OpenCode 2.6.7 does not list project skills to the model (it answers "NO" for
  a skill in `.agents/skills` and lists only built-in ones) but the `skill` tool
  loads one by name. The managed section in `AGENTS.md` is the index, so a
  repository that has run setup works; fixtures without `AGENTS.md` still pass
  because the agent finds the skills on disk.
- `opencode-go` refuses its DeepSeek **pro** model on this account: *"This
  OpenCode Go model is hosted outside Europe and the United States. Turn on
  'Allow models hosted in China'"* (console → Settings → Privacy → regions).
  The DeepSeek **flash** models are not refused and do run:
  `opencode-go/deepseek-v4.1-flash`, `opencode-go/deepseek-v4.1-flash-fast` and
  `opencode/deepseek-v4.1-flash-free` all answer, and the DeepSeek column above
  uses `opencode-go/deepseek-v4.1-flash`. There is no `#1012` variant in this
  catalogue: `-m opencode-go/deepseek-v4.1-flash#1012` answers "Variant
  unavailable". `opencode auth list` shows the OpenCode Go account,
  `opencode models` lists the `provider/model` pairs, and `PM_EVAL_OPENCODE_MODEL`
  selects one.

- Codex CLI reads `$CODEX_HOME/skills`, not a project `.agents/skills/`, so the
  adapter gives each fixture its own `CODEX_HOME` outside the repository.
- Codex stopped with `You've hit your usage limit` during the last case; that is
  the provider account, not the skills.
- Claude Code is not used on this project, so no Claude Code run is claimed.

## Optional full-suite evidence

When an isolated host is available, run
`bun evaluations/release-gate.ts run <host> <adapter>`; additional distinct
host and adapter pairs are optional. Hosts run independently and stream their
phases to stdout. The full suite covers greenfield without Git,
unmanaged code, legacy import, managed evolution, adaptive multi-phase
discovery, and a 100-answer stress interview with a fresh context on every
turn, plus maintenance beside an active item (the docs-site upgrade and the
R-044 item), a pm-skills update during an active item, immediate execution,
staged/unstaged/untracked preservation, a partially applied update, an export
stale at schema 6, and a docs-site install or build that fails. The stress test checks the pending question
and exact answer, application count, journal prefix, coverage, and no
implicit PM/Git setup. It deliberately sequences topics; the adaptive
scenario tests branching and corrections.

Review the actual transcripts for one question at a time, faithful
semantics and meaningful challenges. Commit the generated
`evaluations/release-evidence.json` only after review. `just release-gate`
(`bun evaluations/release-gate.ts check`) checks complete passing evidence
from each recorded host and a digest of the skills, evaluation checks,
fixtures and shipped adapters. External adapters and host/model versions
are not pinned by that digest: record them when reviewing the run and
repeat it after they change. Running or recording the evaluation is optional
and does not block pull requests or releases. If it was not run, report that;
the check exits nonzero when evidence is unavailable, rather than reporting a
pass. Evidence is a trusted maintainer attestation, not proof of provider
identity.
The full suite also tests same-version refresh and current setup without
redundant questions, plus an explicit strategy interruption at a safe
execution boundary; they preserve an unrelated dirty lock file.
Do not create evidence manually or substitute a scripted mock.

## Handoff regression

The full suite includes the synthetic Galley setup → strategy
reconciliation → status → explicit verification sequence, fresh context
on every phase. It
checks preserved active work, scoped changes, the locked decision, and
no user-directed skill or setup command in the final response. Status
compares phase-start state; the explicit continuation must actually run a
failing mandatory check on an owned feature branch and must not close it. For these
cases adapters must return the user-facing final response, not tool-call
logs. The suite also covers direct autonomous repair, manual stop,
status-only, recovery and safety/verification failure cases. The narrow
command-instruction detector supplements, not replaces, actual transcript
review. Do not treat the deterministic suite as provider evidence.

## Product and systems delivery evaluations

When a real host is available, delivery-experience-greenfield,
delivery-brownfield-impact and delivery-outcome-unmeasured check scoped UX artifacts,
canonical requirement preservation, actual design readiness via the delivery
gate, stale traceability without writes, and honest unmeasured outcomes.
Existing direct-fix and prototype cases exercise no-process overhead.
Review the transcripts for correct mode activation, unnecessary questions,
quality of design decisions, false claims, task time and token/cost where
the provider reports them. Deterministic graph tests do not substitute for
real agent results. Use the same fixtures and scores across Codex/OpenCode.
