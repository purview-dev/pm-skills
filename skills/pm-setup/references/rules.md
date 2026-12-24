# Shared rules

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

Every PM skill reads this file once per session, before its first step; a
quick write reads only the sections it cites. The Non-interruption rules
in the managed section override anything here.
On blockers apply the indexed `recovery.md`: diagnose, repair, verify and
resume within authority before returning control. All guards remain.

## Shared definitions

Every `pm-*` skill uses these definitions. The skills do not redefine them.

- **Limits:** read them from the Limits list in `<PM root>/config.md`
  every time. Never hard-code them. If a limit is missing (older installs),
  use the default from the `pm-init` template and state it as an
  `Assumption:`. `NOW.md` holds one item, so only one item is active at a
  time.
- **Current session:** the output of `git branch --show-current`. The
  `Session` field in `NOW.md` starts with a branch name. The session matches
  when the current branch equals that name. Empty output (detached HEAD)
  never matches.
- **Item IDs:** `R-NNN` (at least 3 digits). A new ID is the highest number
  found in `ROADMAP.md`, `NOW.md`, and `LOG.md`, plus 1. IDs are never
  reused. Every `LOG.md` line about a roadmap item includes its ID.
- **Item fields:** `Serves`, `Done when`, `Size`, and `Status` are
  required. `Milestone`, `Owner`, `Depends on`, `Brief`, `Paused
  checkpoint`, `Note`, and `Revisits` are optional. A missing `Owner` means
  `agent`; a missing `Depends on` means `none`; a missing `Revisits` means
  the item is not a revision.
- **Owner:** `agent` (the agent builds it through the workflow), `user`
  (only the user can do it: decisions, accounts, purchases, reviews,
  content), or `both` (the agent builds it with user input). `agent` and
  `both` items are claimed with `pm-next`. `user` items are never claimed;
  the user does them and closes them with `pm-item done`.
- **Claimable:** an item in `## Next` whose `Status` is `ready` or
  `paused`, whose `Owner` is `agent` or `both`, and whose every
  `Depends on` ID appears in `## Done` in `LOG.md`.
- **Completion record:** the PM writes that close an item: its `## Done`
  line in `LOG.md`, `NOW.md` set to idle, its removal from `ROADMAP.md`, the
  brief's `Status: done`, and its milestone's `Status: done (<date>)` when
  it is the last open item of that milestone. `pm-checkpoint` (`done`)
  writes it for the active item; `pm-item` (`done`) for any other.
  `pm-checkpoint` (`done`) runs the principles command checks first and
  writes nothing when one fails, and also records, for a `Note` naming a
  Purview package found in a manifest, its technology entry in
  `ENGINEERING.md` (ADR-014). It is committed on the item's
  branch, inside the item's pull request, before CI runs
  (`<pm-setup skill>/references/commit.md`: Committing PM state, Completion
  rides the branch).
- **Named reference:** an ID written with the words that identify it, so
  the user never has to look a bare ID up. In a list, board, roadmap, or
  status it is `<ID> <title>`; in a question, choice, or change line it is
  `<ID> <title> (owner, size, status)`, `RK-NNN <title> (<RAG>)` for a
  risk, `ADR-NNN <title> (<status>)` for an ADR, or `EP-NNN <title>` for a
  principle; a technology is named by its name. Every skill prints one
  wherever its output names an ID. A bare ID appears only in a literal
  command the user types (`pm-item done R-009`), a file line such as
  `LOG.md`, or a commit message.
- **Optional files:** `STRATEGY.md`, `briefs/`, and `research/` in the PM
  root may be missing in projects initialised before version 4, and
  `RISKS.md` in projects initialised before version 12. `decisions/` may be
  missing in projects initialised before version 21, and so may
  `ENGINEERING.md`. `PRODUCT-DECISIONS.md` may be missing in an install
  before version 21: readers treat its decisions as the `## Decisions`
  section of `STRATEGY.md`, and `pm-strategy` creates the file on its next
  write. Skills that read a missing file treat it as empty; skills that
  write it create it.
- **Every design handoff** (`pm-next` step 10, and a resume, `pop`,
  `rewind`, or `rejoin` into design) lists the accepted and proposed ADRs
  (named references) from the decisions folder, or says there are none,
  and tells the design stage to read the ones its decision touches before
  proposing approaches, to record each architecture decision the spec
  makes with `pm-adr new` or `supersede`, and to name the ADR IDs in the
  spec.
- **Every plan handoff** (`pm-checkpoint` `stage` into plan, `pm-next`
  resuming a `Paused checkpoint` at `plan`, and a resume, `pop`, `rewind`,
  or `rejoin` into plan) lists, in this format:

  ```markdown
  - ADRs: <ADR-NNN <title> (<status>), ... | none>
  - Principles: <EP-NNN <title>: <Rule> (Check: <command | review>); ... | none>
  - Cite the EP and ADR IDs in the tasks they constrain; put each command check in the plan's verification steps.
  ```

  `ADRs` is every `ADR-NNN` the spec names, as named references with their
  status, or `none`. `Principles` is every principle in `ENGINEERING.md`
  whose `Applies to` is `all` or matches a path or glob the spec names, as
  `EP-NNN <title>: <Rule> (Check: <command | review>)`, or `none`; a
  missing `ENGINEERING.md` is `none`. A path the spec names is any
  repository-relative path or glob it gives, backticked or in a file
  table; a glob matches when any named path falls under it, and a glob the
  spec names matches an `Applies to` glob when the two can match a common
  path. A spec naming
  no paths gets only `all` principles, and the list says so (ADR-013).
- **Open inbox count:** inbox files, excluding `README.md`, whose
  `Reviewed` is `never` or older than the last review, plus files with
  `Discuss: yes`.
- **Timestamps:** local time. In bash or zsh, run
  `date "+%Y-%m-%d %H:%M"`. In PowerShell, run
  `Get-Date -Format "yyyy-MM-dd HH:mm"`. Use the one that matches the shell
  in use. For a date only, use the first 10 characters.
- **Review due:** true when the days since `Last review` are at least the
  review cadence, or the open inbox count is at least the inbox threshold.
  If `Last review` is `never`, only the inbox threshold applies.
- **PM file format:** the layout and schema every PM file follows, written
  as checkable rules in `pm-lint`'s `references/rules.md`. Formatting: one
  level-1 heading first, blank lines around headings, lists, and code
  fences, `-` bullets, no trailing spaces or tabs, one final newline. Schema:
  each file's sections, fields, and values as these Shared definitions and
  the `pm-init` templates define them, and the references between files
  (IDs never reused, `Depends on`, `Serves`, `Milestone`, derived RAG).
  Every skill that writes a PM file writes it to these rules, and a PM
  commit lints what it commits. `pm-lint fix` changes layout only; any
  other finding is corrected by the skill that owns the file. A repository
  may run `pm-lint check --staged` as a pre-commit hook.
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
    stage, and tell it to read only `## Shared definitions` of
    `<pm-setup skill>/references/rules.md` and the skill's capture steps. Reply with the skill's background line and continue the step at
    once; the task writes on the fast path and reports back only a
    failure, which the agent prints as `Not saved: <reason>. <the words>`.
    A subagent that blocks the turn is no faster, so without a non-blocking
    one the fast path runs inline: one timestamp and one file write. Run
    one background risk capture at a time, so two never take the same ID.
  - A skill is never forked as a whole for this (for example `context:
    fork`), because its other modes ask the user questions.

## Read before deciding (mandatory)

Any session, inside the lifecycle or not, reads the accepted ADR titles in
the decisions folder before a technical decision, follows them, or
supersedes one through `pm-adr`.
