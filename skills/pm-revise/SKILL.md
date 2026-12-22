---
name: pm-revise
description: Use when work that was already designed, planned, or built is not what the user wanted, a Done when check fails, or the user asks to change, correct, rework, or revise something that already exists, including mid-workflow. Corrects the active item by rewinding a stage or fixing it in place, opens a revision item that revisits the original, or parks the change.
---

# pm-revise

Correct work that is already built. A revision is recorded in PM state, not
only in the conversation, and never reopens a `Done` line, except an
**Unmerged completion** (`<pm-setup skill>/references/definitions.md`).

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions, Roadmap order and edits,
Challenge protocol, Persistence, Asking the user, and Communication
contract; follow the Non-interruption rules in the pm-skills section of the
agent instructions file (`AGENTS.md` or `CLAUDE.md`). PM root is its
`PM state directory` setting (default `planning/`).

## Modes

| Mode | When | Effect |
| --- | --- | --- |
| `inspect` | Always first | Show the item, what was asked, and what exists |
| `rewind` | The spec or the plan is wrong, size `S` or `M` | Pause, set `Stage` back to `design`, `plan`, or `execute`, hand off |
| `fix-in-place` | The implementation is wrong, the plan still holds, or the completion is unmerged | Pause, keep the stage, hand back with the correction |
| `new item` | The original is in `## Done`, another session owns it, or the change is new scope | New `R-NNN` with `Revisits`, at the top of Next |
| `queue` | The original is still open in Next or Later | Raise it in Next, add the correction to its `Note:` |
| `park` | Not now | `pm-park` with `Discuss: yes` |

## Interrupting

This skill may run while a workflow is active (Non-interruption rule 8).
The order is fixed: record the scope, then `pm-checkpoint` (`pause`), then
correct. Never hand back to a development skill while the revision exists
only in the conversation, and never resume the interrupted step silently.

For a product requirement change, run pm-analyse impact and pm-specify
revise first. Preserve old verification evidence, identify affected
contracts, tests, releases and designs, and agree the delivery scope.

## Guard

- If `<PM root>/config.md` or `NOW.md` is missing: `No <PM root> state. Run
  pm-init.` Stop.
- If `<PM root>/briefs/` does not exist and the item has a `Brief`, create
  the directory before writing the revision into it.
- Never edit source code, specs, or plans. PM skills record the correction
  in the brief's `## Revisions` and in `NOW.md`; the workflow skills change
  the spec and the plan.
- If another session owns the active item (`<pm-setup skill>/references/rules.md`: Current
  session) and this branch is not its branch, do not rewind or
  `fix-in-place`. Offer `new item` or `park`.
- If the target is not found in `ROADMAP.md`, `NOW.md`, or `LOG.md`, reply
  `<ID or title> not found.` and list the open IDs as `R-NNN <title>`. Stop.

## Steps

1. **Resolve the target.** Take the active item in `NOW.md`, an `R-NNN`, a
   title, or a `## Done` line in `LOG.md`. When two candidates fit, list up
   to three as `R-NNN <title>` and ask one choice question `Which item is
   wrong?` with them as the options.
2. **Inspect, read-only.** Build the evidence of what was asked and what
   exists:
   - The item's fields and `Done when`, or the `## Done` line in `LOG.md`.
   - The brief's `## Proposal`, `## Done when`, and any existing
     `## Revisions`.
   - The `Spec` and `Plan` paths: whether each exists, and its `- [ ]` and
     `- [x]` counts.
   - When the item is active: `git status --porcelain` and
     `git log --oneline -5`.
   - Items whose `Depends on` names this ID.
   - The ADRs the spec names (`ADR-NNN` IDs in the spec file) and those
     whose `Item` is this ID, with their status, from the decisions folder.

   Show the `## Revision` output block with `Mode:` empty. Write nothing yet.
3. **Ask the revision questions**, one at a time, writing each answer before
   the next. Draft 2 or 3 options from step 2 and put the recommended one
   first:
   1. What is wrong, and what should it do instead? (the screen, route, or
      file, and the words the user used)
   2. Was the mistake in the spec, the plan, or the code? State the evidence
      you found before asking; this answer selects the mode.
   3. How much is affected: which finished plan steps are invalidated? Quote
      the checkbox counts.
   4. What else depends on it: other items, briefs, or a `STRATEGY.md`
      decision?
   5. Contain or patch forward: is anything in use that needs a stop-gap?
   6. Only when the answers reverse an ADR from step 2 and do not state
      the replacement decision: `ADR-NNN <title> (<status>) is reversed.
      What is the replacement decision?` with 2 drafted decisions, and
      `Decide it in design` only when the mode will be `rewind` to
      `design`. `fix-in-place` and `rewind` to `plan` or `execute` never
      reach design again, so they always record a replacement decision.

   Write each answer as a `## Revisions` entry in the brief, in this form:

   ```markdown
   - <YYYY-MM-DD> <what was wrong>. Must now: <what it must do instead>.
     Mode: <rewind to <stage> | fix-in-place | new item R-NNN>. Supersedes:
     <spec or plan path | none>.
   ```

   When the item has no brief, hold the entries and write them into the
   `NOW.md` checkpoint `Context` (step 5), or into the new item's `Note:`
   (step 6).
4. **Choose the mode.** Recommend from the evidence: a wrong spec is
   `rewind` to `design`, a wrong plan is `rewind` to `plan`, a wrong
   implementation is `fix-in-place` at `execute`, an **Unmerged completion**
   is `fix-in-place` at `execute`, an original in `## Done` and merged or
   another session's item or new scope is `new item`, an original still open
   in Next or Later is `queue`, and not now is `park`. Ask one choice
   question `How should <ID title> be corrected?` with the recommended
   option first, the others after it, and `Explain <ID>`.
5. **`rewind` and `fix-in-place`.** These apply to the active item; for a
   `paused` item in Next, run `pm-next <ID>` first, which restores its
   paused checkpoint, then return here.
   - **Unmerged completion:** the item is in `## Done` and `NOW.md` is idle.
     Find the completion commit with
     `git log --oneline --grep "docs(pm): close <ID>"`, restore `NOW.md`
     from its parent (`git show <sha>^:<PM root>/NOW.md`), and remove the
     `## Done` line. Keep `Stage: execute` and the branch as `Session`.
     Skip the `pm-checkpoint` call below.
   - Otherwise run `pm-checkpoint` (`pause`). It writes and commits the
     checkpoint.
   - `rewind`: set `Stage` to the chosen earlier stage. Keep `Brief`,
     `Milestone`, `Serves`, `Owner`, `Size`, `Depends on`, `Revisits`,
     `Note`, `Spec`, `Plan`, and `Started`.
   - `fix-in-place`: keep `Stage`.
   - **Reversed ADR:** when the scope answer reverses the decision of an
     ADR from step 2 (accepted or proposed) and states the new decision,
     apply `pm-adr supersede <ADR-NNN>` with that decision and `Item` the
     active item: its write steps only, no `pm-adr` output, question, or
     commit (this skill's commit covers it). Name both ADRs in the
     `## Revisions` line. When the user chose `Decide it in design`
     (a `rewind` to design only, question 6), name the reversed ADR in the
     `## Revisions` line and supersede nothing; the design stage does it.
   - Replace `## Checkpoint` with a pause block whose `Stopped at`
     names the last step that still holds, whose `Next action` is the first
     step of the corrected work, whose `Start with` is that stage's skill,
     and whose `Context` reads `Revision <date>: <one line>` followed, when
     the item has no brief, by the `## Revisions` entries, then `The
     spec/plan at <path> is superseded.`
   - Commit `docs(pm): revise <ID> rewind to <stage>` or `docs(pm): revise
     <ID> in place`, then hand off to the stage skill from the Handoffs
     table, passing the revision and naming the superseded files.
6. **`new item`.** Create `R-NNN` with a new ID (`<pm-setup skill>/references/rules.md`: Shared definitions),
   `Serves`, `Milestone` copied from the original where it has one, `Owner`,
   an observable `Done when` in the user's terms, `Size`, `Depends on: none`
   unless the user names one, `Status: ready`, `Revisits: <old ID>`, the
   original's `Brief` when it has one, and a `Note:` holding the `## Revisions`
   entries plus `Revision of <old ID> (<done date or last state>).`, and
   `Supersedes ADR-NNN <title> in design.` for each ADR from step 2 the
   revision reverses (supersede nothing here). Place it
   at the top of `## Next` under the **Full Next** rule and name the item
   that moved to Later. Commit it (step 9) before asking `Start <new ID>
   now?` with `Start it now (recommended)` (run `pm-next <new ID>`) and
   `Leave it queued`.
7. **`queue`.** The original is still open: `move <ID> next top` under the
   Roadmap order and edits rules, set `Status: ready`, append the revision
   to its `Note:`, and name the item that moved to Later.
8. **`park`.** Run `pm-park` with `Discuss: yes`, `Kind: improvement` (or
   `bug` when the user is reporting a defect), and `Related: <ID>`. For
   each ADR from step 2 the revision reverses, add
   `- <YYYY-MM-DD> Supersedes ADR-NNN <title> in design.` (today's date)
   under the inbox file's `## Notes`.
9. **Commit** once, after the last PM file is written, unless step 5
   already committed: `docs(pm): revise <ID> <short reason>`.
10. **Hand back.** Invoke the stage skill from the Handoffs table in
    `config.md` and pass the revision. Never name a development skill that
    is not in that table. When the stage is `design` (a `rewind` to
    design), also pass the ADR instruction (`<pm-setup skill>/references/rules.md`:
    **Every design handoff**), naming any ADR the revision reverses and any
    ADR that superseded it in step 5. When the stage is `plan` (a `rewind`
    to plan), pass the principles and ADRs instead (`<pm-setup skill>/references/rules.md`:
    **Every plan handoff**).

## Output

```markdown
## Revision: <ID Title>

- Target: <active | paused | open | done | another session's>
- Wrong: <one line, in the user's words>
- Mode: <rewind to <stage> | fix-in-place at <stage> | new item R-NNN | queued at the top of Next | parked>
- Recorded: <brief path ## Revisions | item Note | inbox file>
- ADR: <ADR-NNN <title> superseded by ADR-NNN <title> (<status>)>
- PM state: <commit result>

## Do this next

1. <one action>
   - Start with: <skill from the Handoffs table, or pm skill>
   - Done when: <observable check>

## Note

- <superseded files, the interrupted step, what moved to Later, assumptions>
```

Omit `ADR` when no ADR was superseded.
