# Context rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step checks scope or loads a file.

## Bounded operations (mandatory)

One skill run is one operation. It writes only the files and fields its
mode names, and it never widens its scope to cover a problem it finds.

When a problem blocks the operation, do not widen it. Use the stack:
`pm-checkpoint` (`push`) suspends the operation, the problem is handled as
its own operation (`pm-bug`, `pm-revise`, or a workflow step), then `pop`
returns to the suspended operation at its checkpoint. Nothing is lost, and
the original operation finishes under its own scope. An emergency is never
a reason to skip the `Done when` check, the completion record, or a PM
commit.

## Persistence (mandatory)

PM files are the only memory that survives compaction and new sessions.

- **Write-through:** write every decision, answer, and status change to
  its PM file in the same turn it is made, before replying. Never hold PM
  decisions only in the conversation, and never batch them to the end of a
  discussion.
- **Every discussion has a file.** Shaping writes the brief after each
  answer. Discovery writes the research report as findings arrive.
  Strategy writes `STRATEGY.md` after each approved section.
- **Open questions are written down:** in the brief's `## Open questions`,
  or in the `Open question` line of the `NOW.md` checkpoint.
- **Files win.** At session start or after compaction, read the PM state
  (`pm-resume`) before acting on PM matters. If recalled conversation
  content contradicts the files, the files are correct.
- Before a session ends, or when context is about to be compacted, with an
  item active, run `pm-checkpoint` (pause).
- When the user asks to pause the session, run `pm-pause`. It also covers
  a PM operation or question in progress with no item active, and
  `pm-resume` continues from its **Pause file**, then deletes it.

## Context budget (mandatory)

One item is one feature or change, and one item is one context. The PM
files carry the state, so a session never needs the conversation that
built the previous item.

- **One item per context.** Claim the item with `pm-next` and finish it
  with `pm-checkpoint` (`done`) in the same item context. Before another
  item, use a fresh host context when available or reset the bounded
  working context from persisted files. An authorised batch continues
  automatically under `references/interaction.md`; if safe continuation
  is unavailable, checkpoint and report. Never start a second in-flight
  item to avoid losing the first: `pm-checkpoint` (`pause`) first.
- **Stage boundaries drop exploration.** When a design or plan handoff
  skill completes, `pm-checkpoint` (`stage`) records the spec or plan path
  and the next stage reads that file instead of the conversation that
  produced it. Do not carry a design discussion into execute.
- **Read the named files only.** A skill reads the files its mode names
  plus the Shared definitions entries it uses. Never read `planning.json`
  as PM state, the whole of `LOG.md`, briefs or `research/` the mode does
  not name, or a whole skill file when one section answers the question.
- **Read the named parts only.** Use `grep` or a line range to reach the
  one item, risk, milestone, or brief entry a step needs. Do not page a
  whole roadmap, risk register, or log into context.
- **Write the template only.** Output holds the skill's fixed sections,
  not a recap of the conversation, the plan, or the brief. Give the one
  next action; follow it automatically when permitted by interaction policy.
- **Compaction.** With an item active, run `pm-checkpoint` (`pause`)
  before compaction or session end. After compaction, `pm-resume` reads
  the files; recalled conversation is discarded, and the files win.
