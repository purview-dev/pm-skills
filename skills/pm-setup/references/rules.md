# Shared rules

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

Everything the `pm-*` skills share lives here. The managed section keeps the
skill table, this file's index, and the two handoff formats.

## Reference legend

- **Reference legend:** the short list of IDs a question or discussion uses,
  each with the words needed to decide it: a milestone's name, focus, and
  items; an item's title, owner, size, status, and position (`Next 3`,
  `Later, M2`); a risk's title, RAG, and status; an ADR's title and status;
  a principle's title, `Check`, and `Applies to`; a `V` line, bet, or inbox
  file's one-line text. A range lists every member, not its ends (`M1 to M4`
  lists M1, M2, M3, and M4). A position lists the item or milestone it names
  and its neighbours, so the user sees where it falls. Print it first, before
  the text that uses the IDs (Asking the user, Communication contract).

## Quick capture

- **Quick capture:** how `pm-park` (`capture`, `agent`) and `pm-risk`
  (`capture`) write during a workflow, so the step in progress keeps its pace.
  It never asks, never commits, and reads no PM file the write does not need.
  - **Fast path:** classify from the words alone. Take the active item ID and
    stage from the session, not `NOW.md`. Write `Related: none` without
    searching; `pm-review` searches when it triages. A risk reads only
    `RISKS.md`, for its new ID and RAG position, right before it writes.
  - **Background:** when a non-blocking subagent or background task is
    available (in Claude Code, the `Agent` tool), hand it the words verbatim,
    the mode, `Source`, and the active item ID and stage. Reply with the
    skill's background line and continue at once; the task reports back only
    a failure, printed as `Not saved: <reason>. <the words>`. Without one,
    run the fast path inline: one timestamp and one file write. Run one
    background risk capture at a time, so two never take the same ID.
  - Never fork a skill as a whole for this (`context: fork`), because its
    other modes ask the user questions.

## Shared definitions

Every `pm-*` skill uses these definitions. The skills do not redefine them.

- **Rules:** this file and the managed section (`AGENTS.md` or `CLAUDE.md`).
  Where a skill says "the rules", it means both.
- **Limits:** read them from the Limits list in `<PM root>/config.md` every
  time; never hard-code them. If one is missing (older installs), use the
  `pm-init` template default and state it as an `Assumption:`. `NOW.md` holds
  one item, so only one item is active at a time.
- **Current session:** the output of `git branch --show-current`. The
  `Session` field in `NOW.md` starts with a branch name; the session matches
  when the branch equals it. Empty output (detached HEAD) never matches.
- **Item IDs:** `R-NNN` (at least 3 digits). A new ID is the highest in
  `ROADMAP.md`, `NOW.md`, and `LOG.md`, plus 1. IDs are never reused. Every
  `LOG.md` line about an item includes its ID.
- **Item fields:** `Serves`, `Done when`, `Size`, and `Status` are required.
  `Milestone`, `Owner`, `Depends on`, `Brief`, `Paused checkpoint`, `Note`,
  and `Revisits` are optional. Missing `Owner` means `agent`; missing
  `Depends on` means `none`; missing `Revisits` means not a revision.
- **Owner:** `agent` (the agent builds it through the workflow), `user` (only
  the user can: decisions, accounts, purchases, reviews, content), or `both`.
  `agent` and `both` items are claimed with `pm-next`; `user` items are never
  claimed and are closed with `pm-item done`.
- **Claimable:** an item in `## Next` whose `Status` is `ready` or `paused`,
  whose `Owner` is `agent` or `both`, and whose every `Depends on` ID appears
  in `## Done` in `LOG.md`.
- **Completion record:** the PM writes that close an item: its `## Done` line
  in `LOG.md`, `NOW.md` set to idle, its removal from `ROADMAP.md`, the
  brief's `Status: done`, and its milestone's `Status: done (<date>)` when it
  is the milestone's last open item. `pm-checkpoint` (`done`) writes it for
  the active item, `pm-item` (`done`) for any other. `pm-checkpoint` (`done`)
  runs the principles command checks first and writes nothing when one
  fails, and records, for a `Note` naming a Purview package found in a
  manifest, its technology entry in `ENGINEERING.md` (ADR-014). It is
  committed on the item's branch, inside its pull request, before CI runs
  (`<pm-setup skill>/references/git.md`: Committing PM state, Completion
  rides the branch).
- **Named reference:** an ID written with the words that identify it, so the
  user never looks a bare ID up. In a list, board, roadmap, or status it is
  `<ID> <title>`; in a question, choice, or change line it is
  `<ID> <title> (owner, size, status)`, `RK-NNN <title> (<RAG>)`,
  `ADR-NNN <title> (<status>)`, or `EP-NNN <title>`; a technology is named by
  its name. Every skill prints one wherever it names an ID. A bare ID appears
  only in a literal command (`pm-item done R-009`), a file line such as
  `LOG.md`, or a commit message.
- **Optional files:** `STRATEGY.md`, `briefs/`, and `research/` may be
  missing in projects initialised before version 4, `RISKS.md` before
  version 12, and `decisions/` or `ENGINEERING.md` before version 21. Readers
  treat a missing file as empty; writers create it.
- **Open inbox count:** inbox files, excluding `README.md`, whose `Reviewed`
  is `never` or older than the last review, plus files with `Discuss: yes`.
- **Timestamps:** local time. In bash or zsh, `date "+%Y-%m-%d %H:%M"`; in
  PowerShell, `Get-Date -Format "yyyy-MM-dd HH:mm"`. For a date only, use the
  first 10 characters.
- **Review due:** true when the days since `Last review` reach the review
  cadence, or the open inbox count reaches the inbox threshold. If
  `Last review` is `never`, only the threshold applies.
- **PM file format:** the layout and schema every PM file follows, as
  checkable rules in `pm-lint`'s `references/rules.md`. Formatting: one
  level-1 heading first, blank lines around headings, lists, and code fences,
  `-` bullets, no trailing spaces or tabs, one final newline. Schema: each
  file's sections, fields, and values as these definitions and the `pm-init`
  templates define them, and the references between files (IDs never reused,
  `Depends on`, `Serves`, `Milestone`, derived RAG). Every writer follows
  them, and a PM commit lints what it commits. `pm-lint fix` changes layout
  only; the owning skill corrects anything else. A repository may run
  `pm-lint check --staged` as a pre-commit hook.

## Roadmap order and edits (mandatory)

`ROADMAP.md` has `## Next` (ordered, at most the max in `config.md`) and
`## Later` (grouped by milestone where one is set). An item's position is the
order of its `### <ID> <Title>` block. In `Later`, milestone groups follow
`STRATEGY.md`'s order, with `Unassigned` last. IDs never change and are never
reused when an item moves.

The edit skills `pm-board`, `pm-roadmap`, `pm-item`, `pm-review`,
`pm-strategy`, `pm-checkpoint`, `pm-next`, `pm-bug`, `pm-revise`, `pm-risk`
(mitigate), and `pm-docs-site` (plan) apply these operations. The view skills
`pm-status`, `pm-board`, `pm-roadmap`, and `pm-up-next` render the same state
without changing order or writing.

- **Position:** `top`, `bottom` (the default), `before <ID>`, or `after <ID>`.
  `before` and `after` name an item in the destination section.
- **move `<ID>` `<next|later>` [`<position>`]:** change section and position
  in one step, keeping every field including `Status`; a plain `move` never
  unblocks or marks ready. `unblock` is separate, run by the board's
  `Waiting -> Next` move. In `Later`, keep the item under its `Milestone`.
- **add `<title>` [`<next|later>`] [`<position>`]:** create one item with a
  new ID, the required fields, and `Status: ready`. Default: bottom of
  `Later`, under its milestone. Apply Challenge protocol checks 1, 2, and 5.
- **insert `<ID>` `<before|after>` `<ID>`:** a `move` within the same section.
- **Board columns:** `Next -> Now` is `pm-next` (claim); `Now -> Next` is
  `pm-checkpoint` (switch); `Next -> For you` and `For you -> Next` change
  `Owner`; `Next -> Waiting` is `block` or `depends`; `Waiting -> Next` is
  `unblock`; `-> Done` is `pm-checkpoint` done for the active item or
  `pm-item done` for a user task, with its Completion record committed on the
  item's branch. `Done` is history in `LOG.md`: a done item returns only as a
  new item with a new ID.
- **Full Next:** when a move, insert, or add would exceed the max, move the
  bottom item of `Next` to the top of `Later` in the same operation and name
  it. Never exceed the max and never drop an item.
- **Active item:** it is in `NOW.md`, not `ROADMAP.md`. Move it with
  `pm-checkpoint` (switch). No board or roadmap edit writes `NOW.md`.
- **Preserve fields:** keep every field the operation does not change,
  including `Brief`, `Paused checkpoint`, `Note`, and `Revisits`. Dependency
  and cycle checks apply whenever `Depends on` changes.
- **Confirm, then commit:** a view writes nothing. An edit shows one line
  (`R-012: Later -> Next top`), asks one choice question when it changes
  order, removes an item from `Next`, or adds an item, then applies it and
  makes one PM commit (`<pm-setup skill>/references/git.md`: Committing PM
  state).

## Non-interruption rules (mandatory)

These rules override any general instruction to invoke skills eagerly,
including Superpowers' `using-superpowers` rule. That rule does **not** apply
to `pm-*` skills, except `pm-park` in capture mode.

1. **An active workflow owns the session.** A workflow is active when any
   Handoffs-table skill, or `systematic-debugging`, `test-driven-development`,
   or `verification-before-completion`, has started and not finished. It stays
   active until it finishes or the user says "stop" or "pause".
2. **No PM skill starts automatically during a workflow.** PM skills run only
   when the user names them or asks for what they do; at session start or
   after compaction (`pm-resume`); right after a design or plan handoff
   completes (`pm-checkpoint`, stage update only); as the completion step
   after execute passes its `Done when` checks and before finish pushes
   (`pm-checkpoint`, `done` only); when the user asks to pause (`pm-pause`);
   when the agent parks its own finding (`pm-park`, capture); when the user or
   agent names a risk (`pm-risk`, capture); or when the workflow records or
   accepts a technical decision (`pm-adr` `new`, `supersede`, `accept`).
3. **Mid-workflow, the only permitted PM writes are `pm-park` and `pm-risk`
   in capture mode, `pm-adr` (`new`, `supersede`, `accept`), and
   `pm-checkpoint` (`push`, `pop`) when the user asks to suspend or resume an
   operation.** `pm-park` writes one inbox file and `pm-risk` one risk in
   `RISKS.md`, each replying with one line before the exact step in progress
   resumes; `pm-adr` writes one or two ADR files and replies
   `Recorded ADR-NNN <title> (<status>).`; `push` writes one stack entry,
   `pop` restores the top entry, and both reply in one line. None of them
   discusses, evaluates, or asks a follow-up, and `pm-adr` never commits.
   `pm-park` and `pm-risk` run as **Quick capture**
   (`<pm-setup skill>/references/rules.md`), in the background when possible.
   A capture the user types while the agent works is handled between tool
   calls and never ends the step. Set `Discuss: yes` to discuss an idea later
   with `pm-shape`. A captured risk keeps `Reviewed: never` until `pm-risk`
   reviews it. Read-only exceptions: `pm-help` (explain, without reading
   state), `pm-rejoin` (`locate`), `pm-export` (`check`, `query`), `pm-lint`
   (`check`, `rules`, `hook`), `pm-docs-site` (`check`), `pm-adr` (`view`,
   `check`), `pm-engineering` (`view`), and `pm-status`, `pm-board`,
   `pm-roadmap`, `pm-up-next`, and `pm-risk` (`view`) when the user explicitly
   asks. None may add, move, insert, close, or reorder during a workflow, and
   the step resumes afterwards. The write exceptions are rule 8
   (`pm-revise`), rule 10 (`pm-checkpoint` push and pop), the stage update and
   completion step in rule 2, and `pm-pause` when the user asks to pause,
   which ends the workflow at its step (rule 1) and writes the **Pause file**;
   rule 9's docs site is not PM state.
4. **If the user names another PM skill mid-workflow**, do not run it. Ask
   `<skill> is at <step>. When should <pm-skill> run?` with `After <skill>
   finishes (recommended)` and `Pause now and run it`. On pause, run
   `pm-checkpoint` (pause), then the requested skill; otherwise continue.
5. **New ideas go to `pm-park`, never to `brainstorming` or `pm-shape`.**
   Discussing an idea starts from `pm-shape`; designing a feature only from
   `pm-next`.
6. **PM state skills write only inside the PM root**, in the main worktree,
   except a Completion record, written in the worktree holding the item's
   branch (`<pm-setup skill>/references/git.md`: Completion rides the branch).
   `pm-setup` may also edit only the managed section, the `Rules version`
   line in `<PM root>/config.md` during an upgrade, the item fields of an
   active `NOW.md` (`pm-setup` Step 5, item 5), and the merge driver: the
   `<PM root>/planning.json merge=pm-export` line in `.gitattributes` and the
   `merge.pm-export` git config (`pm-setup` Step 5, item 6). PM state skills
   never edit source, spec, or plan files; create or remove worktrees or
   branches other than **Item branch** (`pm-next`); `stash`, `reset`, `merge`,
   `push`, `rebase`, or `cherry-pick`, except **PM sync**'s PM branch moves;
   switch branches, except the Feature branches moves; or stage or commit
   outside the PM root.

   The only state-changing git commands a skill runs are the `add` and
   `commit` of one PM commit (`<pm-setup skill>/references/git.md`:
   Committing PM state) and a branch move's `fetch`, `pull --ff-only`,
   `switch`, `switch -c` (`<pm-setup skill>/references/git.md`: Feature
   branches). **PM sync** may also run `merge --ff-only`, `branch -f`,
   `reset --keep`, `reset --soft`, `commit-tree`, `hash-object -w` on the PM
   branch, and `config` for its merge driver. Read-only git (`status`, `log`,
   `branch`, `worktree list`, `diff`, `show`, `rev-parse`, `rev-list`) is
   always allowed.
7. **Other sessions' claims are read-only.** If `NOW.md`'s `Session` does
   not match the current session, treat that item and its files as read-only.
   Inbox files are one-file-per-idea.
8. **`pm-revise` may interrupt a workflow to correct it**, and only it, only
   when the user names the wrong behaviour or asks to revise. Fixed order:
   record the scope, `pm-checkpoint` (`pause`), correct. The interrupted step
   never resumes silently; the user chooses `rewind`, `fix-in-place`,
   `new item`, or `park`. `pm-bug` and other edit skills follow rule 4.
9. **`pm-docs-site` build modes are a workflow step, not a PM skill.**
   `scaffold`, `extend`, and `upgrade` write the **Docs site**, which is code.
   They run only in the `execute` stage of the active item whose `Note` names
   `pm-docs-site`, in the owning session, on a branch other than the PM
   branch, when the plan or the user names them; rule 4's question does not
   apply. They write only the site folder's four files, the `Docs` group in
   the `justfile`, and the AppHost files the Aspire step edits on the user's
   yes, and run `bun add` of the package there. They never write the PM root,
   and never stage, commit, push, or create branches: the workflow commits
   their files. `plan` and `check` are PM skills and follow rules 2 to 6.
10. **`pm-checkpoint` push and pop suspend and restore an operation.** On a
    request to stack, suspend, pause-and-restore, or handle an emergency,
    `push` writes one stack entry and idles `NOW.md`; it may run mid-workflow.
    `pop` restores the top entry and hands back to its stage, after the
    replacing workflow finishes. Both write PM state and reply in one line.
    They do not correct work (rule 8) or capture ideas (`pm-park`). Only one
    item is active: `push` frees the session without losing the suspended
    operation.

## Bounded operations (mandatory)

One skill run is one operation. It writes only the files and fields its mode
names and never widens its scope to cover a problem it finds.

When a problem blocks it, do not widen it. Use the stack: `pm-checkpoint`
(`push`) suspends the operation, the problem is handled as its own operation
(`pm-bug`, `pm-revise`, or a workflow step), then `pop` returns to the
checkpoint. Nothing is lost, and the original operation finishes under its own
scope. An emergency never justifies skipping the `Done when` check, the
completion record, or a PM commit.

## Challenge protocol (mandatory)

Every idea, feature, roadmap item, vision line, milestone, bet, or priority
order is challenged before it is accepted, whether from the user or the agent.
It applies in `pm-init`, `pm-shape`, `pm-discover`, `pm-strategy`,
`pm-purview`, `pm-review`, `pm-item` (add and edit), `pm-board` and
`pm-roadmap` (add), `pm-next` (before claiming), `pm-bug` (duplicate,
severity, impact), `pm-revise` (scope of the rework), `pm-risk` (add,
re-rating, mitigate), `pm-engineering` (add and change), and `pm-docs-site`
(plan). It never applies to `pm-park` or `pm-risk` capture during a workflow.

1. **Problem:** what problem, for whom, and what evidence shows it exists
   (code, data, user reports, `LOG.md`). If none, say so.
2. **Fit:** which `V` line and milestone it serves. Flag any conflict with
   `Out of scope` in `VISION.md` or `Not doing` in `STRATEGY.md`, and any
   earlier drop in `LOG.md`.
3. **Alternatives:** at least two, always including "do nothing" and a
   smaller version. State which wins and why.
4. **Ramifications:** data and migrations, security and privacy, performance,
   user experience, operations and cost, maintenance, dependencies, and
   reversibility. Name the concrete effect or write `none found`.
5. **Cost:** size, and which item in Next it delays.
6. **Assumptions:** what must be true, and the signal that would show it
   wrong.
7. **Agent proposals:** before recommending anything, state the strongest
   argument against it.

How to challenge: make each challenge a concrete claim with evidence
(`src/billing.ts` has no tenant column), not a vague doubt; scale it (size `S`
with a clear problem needs checks 1, 2, and 5 only; `M`, `L`, and anything
strategic need all); put each material challenge to the user as a choice
question and record it, the answer, and the reason in the file being written;
accept the user's decision and do not raise it again unless new evidence
appears, then cite it.

## Persistence (mandatory)

PM files are the only memory that survives compaction and new sessions.

- **Write-through:** write every decision, answer, and status change to its
  PM file in the same turn, before replying. Never keep PM decisions only in
  conversation, and never batch them to the end.
- **Every discussion has a file.** Shaping writes the brief after each
  answer; discovery writes the research report as findings arrive; strategy
  writes `STRATEGY.md` after each approved section.
- **Open questions are written down:** in the brief's `## Open questions`, or
  the `Open question` line of the `NOW.md` checkpoint.
- **Files win.** At session start or after compaction, read the PM state
  (`pm-resume`) before acting. If recalled conversation contradicts the files,
  the files are correct.
- Before a session ends, or before compaction with an item active, run
  `pm-checkpoint` (pause).
- When the user asks to pause the session, run `pm-pause`; it also covers a
  PM operation or question with no item active, and `pm-resume` continues from
  its **Pause file**, then deletes it.

## Context budget (mandatory)

One item is one feature or change. Usually one item is one context: the PM
files carry the state, so a session never needs the conversation that built
the previous item. A size `S` item is the exception below.

- **One item per context, except a small one.** Claim with `pm-next` and
  finish with `pm-checkpoint` (`done`) in the same context. For size `M` or
  `L`, that output ends with a new session (`/new` or `/clear`) before the
  next claim, because the completion and its handoff are all the next session
  reads. A size `S` item may be claimed in the same session straight after a
  `done`, without the reset, when its `Done when` names a handful of files.
  Never start a second item to avoid losing the first: `pm-checkpoint`
  (`pause`) first.
- **Stage boundaries drop exploration.** When a design or plan handoff
  completes, `pm-checkpoint` (`stage`) records the spec or plan path and the
  next stage reads that file, not the conversation. Do not carry a design
  discussion into execute.
- **Read the named files only.** A skill reads the files its mode names plus
  the **Shared definitions** entries it uses. Never read `planning.json` as PM
  state, the whole of `LOG.md`, briefs or `research/` the mode does not name,
  or a whole skill file when one section answers.
- **Read the named parts only.** Use `grep` or a line range to reach the one
  item, risk, milestone, or brief entry a step needs; do not page a whole
  roadmap, risk register, or log into context.
- **Write the template only.** Output holds the skill's fixed sections, not a
  recap of the conversation, plan, or brief. Give the one next action and
  stop.
- **Compaction.** With an item active, run `pm-checkpoint` (`pause`) before
  compaction or session end. After compaction, `pm-resume` reads the files;
  recalled conversation is discarded, and the files win.

## Asking the user (mandatory)

- **Every question uses the agent's interactive question tool** (for example
  `AskUserQuestion` in Claude Code, or `question`/`ask_user` elsewhere),
  including open-ended questions.
- Offer 2 to 4 options, the recommended one first labelled `(recommended)`.
  Label each option with the action or answer it stands for ("Drop R-004",
  "Add to Next"), not a bare keyword. Use the tool's free-text entry for
  custom answers; if it has none, add `Type something`.
- For open-ended questions, draft 2 or 3 likely answers from the repository
  and PM state; the free-text entry covers the rest.
- Make each question stand on its own: the dialog may hide earlier text, so
  include the ID, title, or fact the user needs.
- **Name what you reference.** Never ask about a milestone, item, risk, bet,
  `V` line, brief, or inbox file by ID alone. Print a `## For this question`
  legend (Communication contract) above it, listing each ID with the words
  needed to decide it (`<pm-setup skill>/references/rules.md`: Reference
  legend). A range lists every member and a position its neighbours, so
  `Move R-005 after R-010?` and `Re-plan M1 to M4?` never appear without
  them. Keep to the IDs the question uses.
- **Offer a way to see more.** Add one escape option after the decision
  options; it does not count towards the 2 to 4 and is never an answer:
  `Explain <ID>` for a question that names IDs, `Show the roadmap` for a
  milestone, focus, or ordering question, `Show the board` for an owner,
  column, or "what is in progress" question. On `Explain <ID>`, print that
  item's, risk's, or milestone's full block (`ROADMAP.md`, `RISKS.md`,
  `STRATEGY.md`, `LOG.md`, or the brief) — every field, and a milestone's exit
  criteria and items — then ask again with the same options. On the other
  two, run that read-only view, then ask again. Neither changes state. Where
  the tool caps the count, keep two decision options and the escape option.
- Ask one decision at a time; up to 4 independent questions may share one
  prompt. A dependent question waits.
- Use multi-select when the choices are not exclusive, for example which
  findings to park.
- **Never** print lettered or numbered choices to type, and never ask for
  `yes`, `ok`, `approve`, `a`, or another keyword to continue. Without a
  question tool, ask one plain-language question and accept a free-form
  answer.

## Communication contract (all `pm-*` output)

Output must be literal, predictable, and immediately actionable.

- Lead with the answer or the action. No preamble, no praise, no recap.
- Give **one** next action; offer at most 2 alternatives only when a decision
  is required, one marked recommended.
- Every task states **Done when** as observable checks (a test passes, an
  endpoint returns 200, a file exists).
- Use exact paths, commands, and IDs. No vague verbs ("look into",
  "consider", "maybe") and no idioms.
- **Name every ID.** Write a named reference (Shared definitions) wherever
  output names an item, risk, milestone, bet, or `V` line. A bare ID is never
  a description: the words that identify it go beside it in the same line,
  table row, option, or change line.
- Use the skill's fixed template with the same headings in the same order;
  omit empty optional sections and do not invent new ones.
- Keep to the Context budget: output the template only, without restating the
  plan, brief, or conversation.
- Before a question that names IDs, print the `## For this question` legend
  (Asking the user); it is the only section a question adds.
- **Show before discussing.** When output discusses, compares, challenges, or
  proposes a change to `V` lines, milestones, bets, or items (shaping,
  strategy, review, reordering, re-planning) and names them by ID, print a
  `## For this discussion` legend first
  (`<pm-setup skill>/references/rules.md`: Reference legend), before any
  sentence that uses the IDs. One legend covers the discussion; print it again
  only for IDs it does not list. A question in the same output reuses it
  instead of adding `## For this question`.
- At most 5 bullets per section, except boards, tables, and lists a skill's
  template defines as complete. At most 3 sentences per paragraph.
- State any assumption explicitly as `Assumption: ...`.
- Flag scope changes explicitly as `SCOPE CHANGE: ...`; never expand scope
  silently, park the extra work.
- Neutral wording about progress: report facts (counts, dates), not
  judgements.
