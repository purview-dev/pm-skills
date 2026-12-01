# Shared rules

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

## Shared definitions

- **Reference legend:** the short list of the IDs a question or a
  discussion uses, each with the words needed to decide it: a milestone's
  name, whether it is the focus, and the items in it; a roadmap item's
  title, owner, size, status, and section position (`Next 3`, `Later, M2`);
  a risk's title, RAG, and status; an ADR's title and status; a
  principle's title, `Check`, and `Applies to`; a `V` line,
  bet, or inbox file's one-line text. It lists every member of a range, not
  its ends: `M1 to M4` lists M1, M2, M3, and M4, and `R-005 to R-010` lists
  every item between them in roadmap order. A position (`before R-010`,
  `after M2`) lists the item or milestone it names and its neighbours on
  each side, so the user sees where the new position falls. It is printed
  first, before the text that uses the IDs (Asking the user, Communication
  contract).
- **Quick capture:** how `pm-park` (`capture`, `agent`) and `pm-risk`
  (`capture`) write during an active workflow, so the step in progress
  keeps its pace and its context. It never asks, never commits, and reads
  no PM file the write does not need.
  - **Fast path:** classify from the words alone. Take the active item ID
    and stage from the session, not from `NOW.md`. Write `Related: none`
    without searching; `pm-review` searches when it triages the file. A
    risk reads only `RISKS.md`, for its new ID and RAG position, right
    before it writes.
  - **Background:** when the agent can start a subagent or background task
    that does not block the turn (in Claude Code, the `Agent` tool), hand
    it the words verbatim, the mode, `Source`, and the active item ID and
    stage. Reply with the skill's background line and continue the step at
    once; the task writes on the fast path and reports back only a
    failure, which the agent prints as `Not saved: <reason>. <the words>`.
    A subagent that blocks the turn is no faster, so without a non-blocking
    one the fast path runs inline: one timestamp and one file write. Run
    one background risk capture at a time, so two never take the same ID.
  - A skill is never forked as a whole for this (for example `context:
    fork`), because its other modes ask the user questions.
