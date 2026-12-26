---
name: pm-resume
description: Use at the start of a session, after the context has been compacted, or when the user asks where work stopped or what to do next. Reads the PM state and any pause left by pm-pause, and reports the next action for the agent, the user's own queue, and anything waiting for discussion. Read-only, except that it deletes the pause file once that pause resumes.
---

# pm-resume

Report where work stopped, the one next action, and what is waiting for
the user. Read-only, except for the **Pause file**: when this session
resumes a pause, `pm-resume` deletes the file and commits the deletion.
After compaction, this is how the session gets its memory back: the PM
files win over anything recalled from the conversation.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions, Persistence, Asking the
user, and Communication contract; the Non-interruption rules are in `workflow.md` too. PM root is its `PM state directory` setting (default
`planning/`).

## Guard

- Before checking versions, assess discovery entry if PM state is absent.
  Route a standalone book to pm-specify status or resume, as requested;
  do not require initialization. Report a collision without edits.
- Before step 1, run the upgrade check: compare `Rules version` in
  `config.md` with the number in `<pm-setup skill>/version.txt`; check
  managed drift per upgrade.md even when equal. For discrepancies, report
  only for status requests; otherwise
  follow recovery.md and the upgrade protocol; ask if needed: `Run pm-setup now?` with
  `Run pm-setup now (recommended)` and `Continue on v<old> for this
  session`; on `Continue`, put `Upgrade debt: rules v<old>, skills
  v<new>.` in the `Note`. If `version.txt` is missing, the skills predate
  it: reply `Skills version unknown: update the skills with npx skills
  update.` and continue on the recorded rules. A workflow is never
  interrupted by it.
- If `<PM root>/config.md` or `<PM root>/NOW.md` is missing, reply:
  `No managed PM state. Start product discovery or initialize delivery planning as needed.` Stop.
- If a workflow is active and this is not a post-compaction resume, apply
  Non-interruption rule 4 and stop. After compaction, run the steps
  silently, report only the `## Now` section, and continue the workflow
  step recorded in the checkpoint. If it records recovery, reconcile the
  postconditions and carry forward the attempt count before retrying;
  verify the repair and return to the original failed step.
- If `NOW.md` lacks the fields `Status`, `Item`, `Session`, `Stage`,
  `Spec`, `Plan`, `Started`, or the `## Done when` and `## Checkpoint`
  headings, reply: `NOW.md is malformed: missing <field>. Fix it by hand or
  restore it with git.` Stop. Do not repair it. `Brief` and `Milestone` are
  optional.

## Steps

1. Read `NOW.md`, `config.md`, `ROADMAP.md`, and `STRATEGY.md` (focus
   milestone only). Read `STACK.md` when it exists and count its entries.
   Read `PAUSE.md` when it exists (`<pm-setup skill>/references/formats.md`: Pause file). If
   `NOW.md` has a `Brief`, read its `## Decision` and `## Open questions`.
   If NOW is idle, no stack or pause takes precedence, and specification/DISCOVERY.md is active or paused, report its owning session, area, exact pending question and next action. Read the journal summary via pm-specify scripts/journal.ts; on an unapplied answer, recover it before asking anything. Recommend pm-specify continue rather than claiming an item. On another session, report read-only until explicit transfer.
2. Count the open inbox (`<pm-setup skill>/references/rules.md`: Shared definitions) and the inbox files with
   `Discuss: yes`. List briefs with `Status: shaping`. Count the
   **Uncommitted PM state** files for the `Note` section.
3. Evaluate **Review due** (`<pm-setup skill>/references/rules.md`: Shared definitions).
4. **Remote.** Run `git fetch <remote> --prune` (`<pm-setup skill>/references/sync.md`:
   Remote); it moves remote refs only and writes no file. When the current
   branch is behind its upstream, add the Note `<branch> is <n> commits
   behind <upstream>. Pull: git pull --ff-only`. When the current branch
   is not the PM branch and the local PM branch is behind `<remote>/<PM
   branch>`, name the count only; `pm-next` branches from the **PM base**,
   so the PM branch needs no checkout. When the current branch is a
   **Pending pull request** and `git rev-list --count @{upstream}..HEAD`
   is not 0, add the Note `<branch> has <n> commits not in its pull
   request. Push it before it merges.`
5. If `Status: idle`: check for drift first (`<pm-setup skill>/references/sync.md`: Drift). When the
   current branch is a **Pending pull request** whose `## Done` line is
   written, it is not drift: the next action is `pm-next`, which starts
   from the **PM base**, with the Note `Stay on <branch> until its pull
   request merges.` Otherwise the state has drifted when the current branch
   matches the `Branch name pattern` in `config.md`, because then the
   branch names an item that `NOW.md` does not record. The next action is
   then `pm-rejoin`, not `pm-next`. When the
   stack has an entry, the next action is `pm-checkpoint pop`: suspended
   work comes back before new work is claimed. Otherwise, an open product discovery checkpoint takes precedence; if none, the next action is
   `pm-next`. If no open discovery takes precedence and review is due, it is `pm-review` instead. If no open discovery takes precedence and Next has no
   claimable item, it is the user task that unblocks the most items, or
   `pm-review`.
6. If `Status: active`:
   - **Session match** (`<pm-setup skill>/references/rules.md`: Shared definitions): a mismatch means another
     session owns the item. Report it read-only, unless the current branch
     matches the `Branch name pattern` in `config.md` for this item's ID:
     then the work moved to this branch and the next action is `pm-rejoin`.
     Otherwise the next action is `pm-next` only if Next has a claimable
     item, which would claim a different item. Otherwise it is
     `wait, or ask the owner of <Session>`.
   - If the `Plan` file exists, count its `- [ ]` (open) and `- [x]`
     (done) checkboxes.
   - Check whether the session branch is merged: run
     `git branch -a --merged <remote>/<PM branch>`, using the refs fetched
     in step 4 (a repository with no remote uses the local PM branch). If
     the session branch is listed, the item is **Merged-unclosed**
     (`<pm-setup skill>/references/sync.md`):  add the Note `Branch <branch> is merged but <ID> <title>
     is still active.` and make the next action `pm-rejoin`. Never close it
     after the merge.
   - If total > 0 and open = 0, the next action is `pm-checkpoint` (`done`)
     on this branch, and then the finish skill from the Handoffs table. The
     completion record must be committed before the finish step opens the
     pull request.
   - Otherwise the next action is the `Next action` in the checkpoint. If
     there is no checkpoint, it is the skill for the `Stage` in the
     Handoffs table.
   - If a Spec, Plan, or Brief path is set but the file does not exist, add
     the Note: `Missing file: <path>.`
   - If the next action starts the `design` skill, add a bullet to it:
     `ADRs: <ADR-NNN <title> (<status>), ... | none>`, listing the accepted
     and proposed ADRs from the decisions folder, and say the design skill
     reads the ones its decision touches first (`<pm-setup skill>/references/rules.md`:
     **Every design handoff**). This only lists them; it reads the folder
     and writes nothing.
   - If the next action starts the `plan` skill, add an `ADRs:` bullet and
     a `Principles:` bullet in that format
     (`<pm-setup skill>/references/rules.md`: **Every plan handoff**). This only lists them; it
     reads the decisions folder and `ENGINEERING.md` and writes nothing.
7. **Pause.** When the pause file exists:
   - Its `Session` matches the current session: the pause's `Next action`
     and `Start with` replace the next action from steps 5 and 6, unless
     those made it `pm-rejoin`, which wins. Its `Open question` goes first
     in "For you", and its `Context` lines go under "Decisions so far".
   - Its `Session` is another branch: keep the next action from steps 5
     and 6 and add the Note `Paused on <Session> at <Paused>. To resume it:
     git switch <Session>, then pm-resume.` Do not delete it.
8. **For you:** collect, in this order, up to 5 of: the pause's or the
   checkpoint's `Open question`; `Owner: user` items in Next with
   `Status: ready`, in roadmap order, flagging those that block agent
   items; `## Open questions` from briefs with `Status: shaping`; the count
   of inbox files with `Discuss: yes`.
9. Show the output. Inspect RUN.md when present; a paused or foreign run
   is read-only until its owner explicitly resumes or transfers it. A
   fresh context in the same authorised active run may continue only the
   persisted eligible scope after checking its remaining budget.
   A status-only request stops here without writes.
   When explicit continue/resume intent and the persisted scope authorise
   it, apply `<pm-setup skill>/references/orchestration.md`; in hybrid or
   autonomous mode continue the owned stage without repetitive consent.
   Never consume another session's pause or auto-claim on status. For
   explicit resume of this owned boundary, do not ask again in manual mode.
   Only when a real unapproved decision remains, ask one choice question: `Start "<next action>"
   now?` with the options `Start it (recommended)` and `Show the board
   first` (run `pm-board`, then ask again). If a "For you" item blocks the
   next action, put `Do <user item> first` as the recommended option
   instead. With a matching pause, the question is `Resume "<next action>"
   from the pause of <Paused>?` with `Resume it (recommended)` and `Show
   the board first`.
10. **Clear the pause.** When the user resumes a matching pause (`Resume
    it`, or `Do <user item> first`, or authorised continuation), delete `<PM root>/PAUSE.md`, make one
    PM commit (`<pm-setup skill>/references/commit.md`: Committing PM state) with `docs(pm): resume session
    on <branch>`, and report it as a Note. Then start the pause's `Start
    with`. This is the only file `pm-resume` writes. After compaction, the
    silent resume in the Guard clears a matching pause the same way before
    it continues the workflow step.

## Output

```markdown
## Now

- Item: <ID Title | none>
- Stage: <stage | none>
- Progress: <done>/<total> plan steps | no plan yet
- Last checkpoint: <date time | none>
- Stack: <n suspended | none>
- Paused: <YYYY-MM-DD HH:MM on <branch>, at <Running> | none>
- Focus: <M Name | none set>

## Decisions so far

- <from the checkpoint and the brief's Decision, only if any>

## Do this next

1. <one action>
   - Start with: <exact command, file, or skill name>
   - Done when: <observable check>
   - ADRs: <ADR-NNN <title> (<status>), ... | none; for design every accepted and proposed ADR, for plan the ADRs the spec names; only when the action starts design or plan>
   - Principles: <EP-NNN <title>: <Rule> (Check: <command | review>); ... | none; only when the action starts plan>

## For you

- <open question, user task, or idea waiting for discussion>

## Note

- <only if needed: review due, inbox count, session mismatch, drift, uncommitted PM state, missing file, a pause on another branch, the pause-cleared commit>
```
