# Workflow rules

Part of the pm-skills rules, installed with `pm-setup`. Read once per session with `rules.md`, before a skill's first step.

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
   branch (`<pm-setup skill>/references/commit.md`: Completion rides the branch).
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
   `commit` of one PM commit (`<pm-setup skill>/references/commit.md`:
   Committing PM state) and a branch move's `fetch`, `pull --ff-only`,
   `switch`, `switch -c` (`<pm-setup skill>/references/branch.md`: Feature branches). **PM sync** may also run `merge --ff-only`, `branch -f`,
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

## Asking the user (mandatory)

- **Every question uses the agent's interactive question tool** (for
  example `AskUserQuestion` in Claude Code, or the `question` or
  `ask_user` tool in other agents). This includes open-ended questions.
- Offer 2 to 4 options. Put the recommended option first and add
  `(recommended)` to its label. Label each option with the action or
  answer it stands for ("Drop R-004", "Add to Next"), not a bare keyword.
  Rely on the tool's built-in free-text entry for custom answers; if the
  tool has none, add a `Type something` option.
- For open-ended questions, draft 2 or 3 likely answers from the
  repository and PM state and offer them as options. The free-text entry
  covers anything else.
- Make each question stand on its own. The dialog may hide earlier text,
  so include the ID, title, or fact the user needs to decide.
- **Name what you reference.** Never ask about a milestone, item, risk,
  bet, `V` line, brief, or inbox file by ID alone. Print a `## For this question`
  legend (Communication contract) above the question, listing each ID it
  names with the words needed to decide it (`<pm-setup skill>/references/rules.md`: Reference
  legend). A range lists every member and a position lists its neighbours,
  so `Move R-005 after R-010?` and `Re-plan M1 to M4?` are never asked
  without them. Keep it to the IDs the question uses; do not print the
  whole roadmap.
- **Offer a way to see more.** Add one escape option after the decision
  options; it does not count towards the 2 to 4 and is never an answer.
  `Explain <ID>` when the question names IDs, `Show the roadmap` for a
  milestone, focus, or ordering question, `Show the board` for an owner,
  column, or "what is in progress" question. On `Explain <ID>`, print that
  item's, risk's, or milestone's full block from its file (`ROADMAP.md`,
  `RISKS.md`, `STRATEGY.md`, `LOG.md`, or the brief) — every field, and for a milestone
  its exit criteria and its items — then ask the same question again with
  the same options. On `Show the roadmap` or `Show the board`, run that
  read-only view (`pm-roadmap`, `pm-board`), then ask the same question
  again. Neither changes state. Where the tool caps the option count, keep
  two decision options and the escape option.
- Ask one decision at a time. Up to 4 independent questions may share one
  prompt when the tool supports it. A question that depends on an earlier
  answer waits for it.
- Use multi-select when the choices are not exclusive, for example which
  findings to park.
- **Never** print lettered or numbered choices for the user to type, and
  never ask the user to reply `yes`, `ok`, `approve`, `a`, or any other
  keyword to continue. If no question tool exists, ask one plain-language
  question and accept a free-form answer.

## Communication contract (all `pm-*` output)

Output must be literal, predictable, and immediately actionable.

- Lead with the answer or the action. No preamble, no praise, no recap.
- Give **one** next action. Offer at most 2 alternatives only when a
  decision is required, and mark one as recommended.
- Every task states **Done when** as observable checks (a test passes, an
  endpoint returns 200, a file exists).
- Use exact file paths, commands, and IDs. No vague verbs ("look into",
  "consider", "maybe"). No idioms.
- **Name every ID.** Write a named reference (Shared definitions: `<pm-setup skill>/references/rules.md`) wherever
  output names an item, risk, milestone, bet, or `V` line. A bare ID is
  never a description: the words that identify it go beside it in the
  same line, table row, option, or change line.
- Use the skill's fixed template with the same headings in the same order
  every time. Omit empty optional sections. Do not invent new sections.
- Keep to the Context budget: output the template only, and do not restate
  the plan, brief, or conversation.
- Before a question that names IDs, print the `## For this question` legend
  (Asking the user). It is the only section a question adds.
- **Show before discussing.** When output discusses, compares, challenges,
  or proposes a change to `V` lines, milestones, bets, or items (shaping,
  strategy, review, reordering, re-planning) and names them by ID, print a
  `## For this discussion` legend first (`<pm-setup skill>/references/rules.md`: Reference
  legend), before any sentence that uses the IDs. One legend covers the
  discussion; print it again only for IDs it does not list. A question in
  the same output reuses it instead of adding `## For this question`.
- At most 5 bullets per section, except boards, tables, and lists that a
  skill's template defines as complete. At most 3 sentences per paragraph.
- State any assumption explicitly as `Assumption: ...`.
- Flag scope changes explicitly as `SCOPE CHANGE: ...`. Never expand scope
  silently; park the extra work instead.
- Neutral wording about progress. Report facts (counts, dates), not
  judgements.
