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

Each adapter installs every shipped skill into the fixture's `.agents/skills/`
and `.claude/skills/`, which OpenCode and Codex read, and excludes those paths
through `.git/info/exclude` so installing skills never looks like the agent
changing the working tree. The Codex adapter gives each fixture its own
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

## Stable release gate

Run `bun evaluations/release-gate.ts run <host A> <adapter A> <host B> <adapter B>`
with two independently configured, trusted agent hosts. Required cases cover
greenfield without Git, unmanaged code, legacy import, managed evolution,
adaptive multi-phase discovery, and a 100-answer stress interview with a
fresh context on every turn. The stress test checks the pending question
and exact answer, application count, journal prefix, coverage, and no
implicit PM/Git setup. It deliberately sequences topics; the adaptive
scenario tests branching and corrections.

Review the actual transcripts for one question at a time, faithful
semantics and meaningful challenges. Commit the generated
`evaluations/release-evidence.json` only after review. The stable release
workflow checks complete passing evidence from two labelled hosts and a
digest of the exact skills and evaluation inputs. Evidence is a trusted
maintainer attestation, not cryptographic proof of provider identity.
The gate also tests same-version refresh and current setup without
redundant questions, plus an explicit strategy interruption at a safe
execution boundary; they preserve an unrelated dirty lock file.
Prereleases remain available for testing without provider credentials.
Do not create evidence manually or substitute a scripted mock.

## Handoff regression

The stable gate includes the synthetic Galley setup → strategy
reconciliation → status → explicit verification sequence, fresh context
on every phase. It
checks preserved active work, scoped changes, the locked decision, and
no user-directed skill or setup command in the final response. Status
compares phase-start state; the explicit continuation must actually run a
failing mandatory check on an owned feature branch and must not close it. For these
cases adapters must return the user-facing final response, not tool-call
logs. The gate also requires direct autonomous repair, manual stop,
status-only, recovery and safety/verification failure cases. The narrow
command-instruction detector supplements, not replaces, actual transcript
review. Do not treat the deterministic suite as provider evidence.
