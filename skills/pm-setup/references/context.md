# Context rules

Part of the pm-skills rules, installed with `pm-setup`. Read when a step checks scope or loads a file.

## Bounded operations (mandatory)

One skill run is one operation. It writes only the files and fields its
mode names, and it never widens its scope to cover a problem it finds.

Recover within approved scope using recovery.md and proportionality.md. Suspend only for a separately authorised operation that actually interrupts owned work. Persistence and decision reuse are defined once in workflow.md.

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
- **Report only useful results.** Follow the communication contract in workflow.md.
- **Compaction.** With an item active, run `pm-checkpoint` (`pause`)
  before compaction or session end. After compaction, `pm-resume` reads
  the files; apply the persistence and revision rules in workflow.md.
