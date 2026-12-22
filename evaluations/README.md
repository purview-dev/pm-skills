# Behavioural evaluations

These opt-in scenarios exercise an actual agent against disposable git
fixtures. They are separate from fast deterministic unit tests and do
not call any provider automatically.

Run `bun evaluations/run.ts --list` for cases. To run, supply a trusted
local executable adapter: `bun evaluations/run.ts /path/to/adapter`.
The runner sends JSON on stdin containing the scenario prompt, ordered
user answers, repository path and skills path. The adapter installs or
exposes the skills, runs the chosen agent in that fixture and feeds the
answers only as questions are asked. Its stdout is the agent transcript
(or final reply); nonzero exit is failure. The adapter may use the
user-authorised provider credentials; the runner does not send them itself.
Use an isolated agent environment with no access to other workspaces,
production services or personal data. The temporary directory is not a
security sandbox for an untrusted adapter.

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
