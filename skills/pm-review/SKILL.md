---
name: pm-review
description: Use when the user asks for a weekly review or triage, or pm-resume reports review is due. Triages the inbox one idea at a time, challenges roadmap health against the vision and strategy, and reorders Next.
---

# pm-review

Triage the inbox and re-order the roadmap against `VISION.md` and
`STRATEGY.md`. Larger changes to focus or milestones go to `pm-strategy`;
ideas that need discussion go to `pm-shape`.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions, Challenge protocol,
Persistence, Asking the user, and Communication contract; the Non-interruption rules are in `workflow.md` too, and the edit rules are in `<pm-setup skill>/references/edits.md`. PM root is its `PM state directory`
setting (default `planning/`).

## Guard

- If `<PM root>/config.md` is missing: `No <PM root> state. Run pm-init.`
  Stop.
- If a workflow is active, apply Non-interruption rule 4 and stop.
- Do not change the active item in `NOW.md`.

## Steps

1. Read `VISION.md`, `STRATEGY.md`, `ROADMAP.md`, `NOW.md`, `LOG.md`, and
   `config.md`.
2. State these facts (all computable):
   - Days since last review, and days the active item has been active
     (from `Started`).
   - Items closed since the last review (`LOG.md` Done lines dated after
     it), split by owner.
   - Open inbox count, `Discuss: yes` count, Next count against the max,
     Later count.
   - Open `Kind: bug` files by severity, blockers named first.
   - Focus milestone progress: `<M Name>` done and open, with each open
     item as `R-NNN <title>` (`<pm-setup skill>/references/rules.md`: Reference legend).
3. **Triage the open inbox one file at a time**: `Kind: bug` files with a
   higher severity first, then oldest first. Skip files
   whose `Reviewed` date is after the last review unless they have
   `Discuss: yes`. For each, show its title, kind, source, and idea, apply
   the Challenge protocol checks 1, 2, and 5, state the result in one line,
   and ask one choice question: `What should happen to "<title>"?` with
   the proposed action first (recommended) and the next two most plausible
   actions. When the file has `Related: none` and a `Context` other than
   `none` (a Quick capture skipped the search), grep `ROADMAP.md` and the
   inbox for its key nouns first, and propose `Merge into <ID> <title>`
   when one matches. Wait for the answer, then apply it before the next
   file:
   - `Add to Next` or `Add to Later`: new roadmap item with a new ID
     (`<pm-setup skill>/references/rules.md`: Shared definitions), `Serves`, `Milestone`, `Owner`, `Done when`,
     `Size`, `Depends on`, `Status: ready`, and the idea text in `Note:`.
     Place it with the **Roadmap order and edits** rules. If it has a
     brief, set `Brief:` and update the brief's `Status`. Recommend `Shape
     it` instead for size `M` or `L`, or an unclear problem.
   - `Merge into <ID> <title>`: append the idea as a `Note:` line on that item.
   - `Shape it`: set `Discuss: yes`. It is listed in "Do this next" and
     shaped after the review, not during it.
   - `Keep it parked`: set `Reviewed:` to today. Use for inspiration and
     ideas that are not yet actionable.
   - `Drop it`: append to `## Dropped` in `LOG.md`:
     `- <date> <title>. Reason: <one line>.`
   - Delete the inbox file after `Add` or `Merge` or `Drop` is applied.
4. **Roadmap health.** Check for, and state as challenges with evidence:
   - Next items that do not serve the focus milestone.
   - Items with no `Serves`, an unobservable `Done when`, or size `L`.
   - Blocked items past the stale limit in `config.md`.
   - `Depends on` cycles, or dependencies on dropped items.
   - `Owner: user` items that block agent items and have not moved since
     the last review.
   - The active item running longer than twice the average from `LOG.md`.
   - Open risks in `RISKS.md` (`<pm-setup skill>/references/formats.md`: Risk register) with
     `Reviewed: never` or a date before the last review, and red risks whose
     `Mitigation` is `none`.

   For each, name the item as `R-NNN <title>`, propose one fix, and ask a
   choice question with the fix first plus `Explain <ID>`. Risks are not
   changed here: name them as `RK-NNN <title> (<RAG>)` and recommend
   `pm-risk review` in "Do this next".

   **Stale proposed ADRs.** When `<PM root>/decisions/` exists, list the
   ADRs with `Status: proposed` and a `Date` at least the review cadence
   (`config.md` Limits) before today, imported ADRs included. For each,
   print the `## For this question` legend, unless a `## For this
   discussion` legend in this output already lists the ADR, and ask:
   `ADR-NNN <title> has
   been proposed since <date>. What should happen to it?` with `Accept it
   (recommended)`, `Deprecate it`, `Keep it proposed`, and `Explain
   ADR-NNN`. Recommend `Keep it proposed (recommended)` instead when its
   `Item` is still open (active in `NOW.md`, in `ROADMAP.md`, or
   **Claimed on a branch**), because its decision is not built yet, and
   `Deprecate it` when its `Item` is in `## Dropped` in `LOG.md`. Apply `pm-adr accept` or `pm-adr deprecate`
   (asking the reason with two drafted options): their write steps only,
   with no `pm-adr` output or commit; step 8 commits them. `Keep it
   proposed` writes nothing.
5. **Order Next.** Apply the **Roadmap order and edits** rules. If Next is
   above its max, propose which items move to Later. If it has fewer
   claimable items than the max, propose promotions from Later. Order Next
   by focus milestone, then dependency, then the vision's v1 outcomes. Show
   the proposed order as `R-NNN <title>` lines (`<pm-setup skill>/references/rules.md`:
   Reference legend), then ask one choice question: `Accept this Next
   order?` with the options `Accept (recommended)`, `Change the order`, and
   `Show the roadmap`.
6. **Strategy check.** If the focus milestone's items are all done, or the
   findings contradict a bet or assumption in `STRATEGY.md`, recommend
   `pm-strategy` in "Do this next" and say why. Vision changes are made
   only with `pm-strategy` (vision mode).
7. Set `Last review` Date in `config.md` to today. Append to `## Reviews`
   in `LOG.md`: `- <date> Inbox <n> to <m>. <one-line summary>.`
8. **Commit** the PM state (`<pm-setup skill>/references/commit.md`: Committing PM state), with the message
   `docs(pm): review <date>`.

## Output

```markdown
## Review <YYYY-MM-DD>

- Closed since last review: <n> (<n> by you)
- Inbox: <before> to <after> (<n> to shape)
- Next: <n>/<max>. Later: <n>.
- Focus: <M Name> <done>/<total>
- Risks: <n> open (<r> red, <a> amber, <g> green), <n> to review
- ADRs: <ADR-NNN <title>: proposed -> <accepted | deprecated | kept>, ... | none stale>
- Challenges: <n> raised, <n> applied
- PM state: <commit result>

## Do this next

1. <Run pm-shape on <title> | Run pm-risk review | Run pm-strategy: <reason> | Run pm-next>
   - Start with: <skill name>
   - Done when: <brief written | STRATEGY.md updated | NOW.md shows the claimed item>
```
