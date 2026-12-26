# Workflow rules

Part of the pm-skills rules, installed with `pm-setup`. Read once per session with `rules.md`, before a skill's first step.

## Non-interruption rules (mandatory)

These rules protect ongoing work and user decisions.

1. **An active workflow owns the session.** It is active when any
   Handoffs-table skill has started and not finished; it stays
   active until it finishes or the user says "stop" or "pause".
   An active pm-specify interview similarly owns its discovery session;
   do not derail it with roadmap or delivery work.
2. **Route intent, do not wait for a skill name.** Use the intent router in the managed rules and `references/interaction.md`
   for scoped stage boundaries.
   Do not start unrelated work during a workflow. PM skills run on user intent,
   authorised orchestration or read-only questions; at session start or after
   compaction (`pm-resume`); right after a design or plan handoff
   (`pm-checkpoint`, stage update); as the completion step after execute
   passes `Done when` and before finish pushes (`pm-checkpoint`, `done`); on a
   pause request (`pm-pause`); when the agent parks a finding (`pm-park`,
   capture); when the user or agent names a risk (`pm-risk`, capture); or when
   the workflow records or accepts a technical decision (`pm-adr` `new`,
   `supersede`, `accept`).
3. **Mid-workflow, only these PM writes are allowed:** `pm-park` and `pm-risk`
   (capture), `pm-adr` (`new`, `supersede`, `accept`), and `pm-checkpoint`
   (`push`, `pop`) on a suspend or resume. `pm-park` writes one inbox file and
   `pm-risk` one risk in `RISKS.md`, each replying in one line before the step
   resumes; `pm-adr` writes one or two ADR files and replies
   `Recorded ADR-NNN <title> (<status>).`; `push` writes one stack entry and
   `pop` restores the top, each replying in one line. None discusses,
   evaluates, or asks a follow-up; `pm-adr` never commits. `pm-park` and
   `pm-risk` run as **Quick capture** (`<pm-setup skill>/references/rules.md`),
   in the background when possible. A capture typed while the agent works is
   handled between tool calls and never ends the step; `Discuss: yes` defers
   discussion to `pm-shape`; a captured risk keeps `Reviewed: never` until
   `pm-risk` reviews it. Read-only exceptions: `pm-help` (explain), `pm-setup` (assess),
   `pm-rejoin` (`locate`), `pm-export` (`check`, `query`), `pm-lint` (`check`,
   `rules`, `hook`), `pm-docs-site` (`check`), `pm-adr` (`view`, `check`),
   `pm-engineering` (`view`), and `pm-status`, `pm-board`, `pm-roadmap`,
   `pm-up-next`, `pm-risk` (`view`) when asked; none adds, moves, inserts,
   closes, or reorders during a workflow. The other writes are rule 8, rule
   10, rule 2's stage update and `done`, and `pm-pause` on request, which ends
   the workflow at its step and writes the **Pause file**. Rule 9's docs site
   is not PM state.
4. **If the user requests unrelated work mid-workflow**, do not start it,
   except a user-requested or upgrade-gate pm-setup upgrade at a safe
   boundary of the owning workflow. Follow `migration.md` for scoped
   writes, export refresh, preservation and resume; no structural imports.
   For an explicit new operation requested now, checkpoint the owning
   item at a safe boundary, execute on its branch, and preserve the resume
   action; the checkpoint authorises this transition, not another pause. If timing is unclear, ask whether to finish
   or pause. Never interrupt in-flight writes, take foreign ownership or
   mark an item done without verification.
5. **Unrelated new ideas during delivery go to `pm-park`.**
   Otherwise use pm-specify, pm-explore or pm-shape as appropriate.
6. **PM state skills write only inside the PM root**, in the main worktree,
   except standalone pm-specify (book only, no Git), or a Completion record
   in the worktree holding the item's branch
   (`<pm-setup skill>/references/commit.md`: Completion rides the branch).
   `pm-setup` may also edit only the managed section, the `Rules version`
   line, missing Commits settings and explicitly approved legacy Handoffs migration in `config.md` on upgrade, an active `NOW.md`'s item fields
   (`pm-setup` Step 5, item 5), and the merge driver: the
   `planning.json merge=pm-export` line in `.gitattributes` and its git
   config (`pm-setup` Step 5, item 6). Native design, plan and execute handoffs, and an explicitly authorised pm-explore, are workflow steps, not PM state skills. PM state skills never edit source, delivery spec, or plan
   files; create or remove worktrees, or branches other than the **Item
   branch** (`pm-next`); `stash`, `reset`, `merge`, `push`, `rebase`, or
   `cherry-pick`, except **PM sync**'s PM branch moves; switch branches,
   except the Feature branches moves; or stage or commit outside the PM root.

   The only state-changing git commands are one PM commit's `add` and
   `commit` (`<pm-setup skill>/references/commit.md`: Committing PM state)
   and a branch move's `fetch`, `pull --ff-only`, `switch`, `switch -c`
   (`<pm-setup skill>/references/branch.md`: Feature branches). **PM sync**
   may also run `merge --ff-only`, `branch -f`, `reset --keep`, `reset
   --soft`, `commit-tree`, `hash-object -w` on the PM branch, and `config`
   for its merge driver. `pm-ship` runs the commands rule 11 grants.
   Read-only git is always allowed. The owning orchestration controller may
   write only its approved bounded batch record RUN.md at safe boundaries
   under the PM commit policy; no new item without verified authority.
   It may set config Interaction Mode only on an explicit preference request.
7. **Other sessions' claims are read-only.** If `NOW.md`'s `Session` does not
   match, treat that item and its files as read-only. Inbox files are
   one-file-per-idea.
8. **`pm-revise` may interrupt a workflow to correct it**, and only it, only
   when the user names the wrong behaviour or asks to revise. Order: record
   the scope, `pm-checkpoint` (pause), correct. The step never resumes
   silently; the user chooses `rewind`, `fix-in-place`, `new item`, or `park`.
   Other edit skills follow rule 4.
9. **`pm-docs-site` build modes are a workflow step, not a PM skill.**
   `scaffold`, `extend`, and `upgrade` write the **Docs site**, which is code.
   They run only in the `execute` stage of the active item whose `Note` names
   `pm-docs-site`, in the owning session, on a non-PM branch, when the plan or
   user requests them; rule 4 does not apply. They write only the site's four
   files, the `Docs` group in the `justfile`, and AppHost files the Aspire step
   edits on the user's yes, and run `bun add` there. They never write the PM
   root or stage, commit, push, or create branches: the workflow commits their
   files. `plan` and `check` are PM skills and follow rules 2 to 6.
10. **`pm-checkpoint` push and pop suspend and restore an operation.** On a
    stack, suspend, pause-and-restore, or emergency request, `push` writes one
    stack entry and idles `NOW.md`; it may run mid-workflow. `pop` restores
    the top entry after the replacing workflow finishes. Both write PM state
    and reply in one line; neither corrects work (rule 8) nor captures ideas.
    Only one item is active: `push` frees the session without losing the
    suspended operation.
11. **`pm-ship` is the `finish` stage**, a workflow step, not a PM state
    skill, so rule 6 does not bind it. It runs in the owning session on the
    item branch after `pm-checkpoint` (`done`). It may fix code in the
    item's scope and commit it on the branch, run `git push -u <remote>
    <item branch>` (never `--force`), the host CLI's pull request and
    pipeline commands (`gh pr`, `gh run view`, `az repos pr`, `az pipelines
    runs`), and, after the host reports the pull request merged, `git switch
    <PM branch>`, **PM sync** `pull`, `git branch -D <item branch>`, and
    `git push <remote> --delete <item branch>`. It never writes the PM root,
    bypasses a policy, rebases, merges locally, or removes a worktree.

Recovery follows recovery.md within existing authority and ownership.

## Assurance substeps

During a claimed item, pm-verify, pm-debug, pm-accept, pm-test,
pm-code-review and pm-delegate are named workflow
substeps, not unrelated PM operations; pm-analyse is read-only. pm-verify
may append criterion evidence to specification/EVIDENCE.md in the main
worktree under the owning session and PM commit procedure. pm-checkpoint done may carry the verification receipt and relevant evidence
on the item branch. Test and review source changes follow pm-execute scope.
pm-worktree may create/remove only expressly approved isolated worktrees,
without altering another claim or PM state. No other writes are granted. Manual acceptance evidence
belongs with the item; evidence must reference the actual revision.
Follow assurance.md; delegation is optional and requires host/user authority.

## Persistence (mandatory)

PM files are the only memory that survives compaction and new sessions.

- **Write-through:** snapshot status/index before writes, record owned paths.
  Persist decisions, answers and status in the same turn, before replying.
- **Every durable PM discussion has a file.** Shaping writes the brief after each
  answer; discovery writes research as findings arrive; strategy writes
  `STRATEGY.md` after each approved section; pm-specify writes the canonical
  requirements and DISCOVERY.md after each decision. Explorations that the
  user has not asked to retain need no PM state.
- **Open questions are written down:** in the brief's `## Open questions`, or
  the `Open question` line of the `NOW.md` checkpoint.
- **Files win.** At session start or after compaction, read the PM state
  (`pm-resume`) before acting. If recalled conversation contradicts the files,
  the files are correct.
- Before compaction or ending owned active work, checkpoint progress.
  A status-only or unrelated completed operation does not modify a pause.
- When the user asks to pause, run `pm-pause`; it also covers a PM operation
  with no item active, and `pm-resume` continues from its **Pause file**, then
  deletes it.

## Asking the user (mandatory)

- **Every question uses the agent's interactive question tool** (for example
  `AskUserQuestion` in Claude Code, or `question`/`ask_user` elsewhere),
  including open-ended questions.
- Offer 2 to 4 options, the recommended first labelled `(recommended)`, each
  labelled with the action or answer it stands for ("Drop R-004", "Add to
  Next"), not a bare keyword. Use the tool's free-text entry for custom
  answers; if it has none, add `Type something`.
- For open-ended questions, draft 2 or 3 likely answers from the repository
  and PM state; free text covers the rest.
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
  `Explain <ID>` for a question naming IDs, `Show the roadmap` for a
  milestone, focus, or ordering question, `Show the board` for an owner,
  column, or "what is in progress" question. On `Explain <ID>`, print that
  item's, risk's, or milestone's full block (`ROADMAP.md`, `RISKS.md`,
  `STRATEGY.md`, `LOG.md`, or the brief), every field, and a milestone's exit
  criteria and items, then ask again with the same options. On the other two,
  run that read-only view, then ask again. Neither changes state. Where the
  tool caps the count, keep two decision options and the escape option.
- Interaction policy overrides question templates: no repeated approval
  of explicit, settled or delegated choices. Manual honours its granularity;
  discovery asks one meaningful question at a time.
- Ask one decision at a time; up to 4 independent questions may share one
  prompt. A dependent question waits.
- Use multi-select when choices are not exclusive, for example which findings
  to park.
- Do not print lettered or numbered choices to type unless the user has explicitly chosen that convention; and never ask for
  `yes`, `ok`, `approve`, `a`, or another keyword to continue. Without a
  question tool, ask one plain-language question with descriptive options and accept a free-form answer.
- If the question tool is missing, fails or is cancelled (a headless host
  answers `This non-interactive run cannot ask the user questions`), ask the
  same question in plain prose, with its options, and wait for the reply. Never
  treat that error as permission to assume an answer or to carry on without one.

## Communication contract (all `pm-*` output)

Output must be literal, predictable, and immediately actionable.

- Lead with the answer or the action. No preamble, no praise, no recap.
- Execute the authorised next action; report one remaining action only
  when stopped, with alternatives only for a real decision.
- Every task states **Done when** as observable checks (a test passes, an
  endpoint returns 200, a file exists).
- Use exact paths and named IDs. Commands belong in internal checkpoints,
  observed verification evidence, or explicitly requested CLI help, not
  instructions for the user. No vague verbs or idioms.
- **Name every ID.** Write a named reference (Shared definitions:
  `<pm-setup skill>/references/rules.md`) wherever output names an item, risk,
  milestone, bet, or `V` line. A bare ID is never a description: the words
  that identify it go beside it in the same line, table row, option, or change
  line.
- Apply the completion contract in orchestration.md before any output
  template. A template is not a handoff and never authorises work.
  Omit empty sections; keep context lean.
- Before a question that names IDs, print the `## For this question` legend
  (Asking the user); it is the only section a question adds.
- **Show before discussing.** When output discusses, compares, challenges, or
  proposes a change to `V` lines, milestones, bets, or items (shaping,
  strategy, review, reordering, re-planning) and names them by ID, print a
  `## For this discussion` legend first (`<pm-setup skill>/references/rules.md`:
  Reference legend), before any sentence that uses the IDs. One legend covers
  the discussion; print it again only for IDs it does not list. A question in
  the same output reuses it instead of adding `## For this question`.
- At most 5 bullets per section, except boards, tables, and lists a skill's
  template defines as complete. At most 3 sentences per paragraph.
- State any assumption explicitly as `Assumption: ...`.
- Flag scope changes explicitly as `SCOPE CHANGE: ...`; never expand scope
  silently, park the extra work.
- Neutral wording about progress: report facts (counts, dates), not
  judgements.
