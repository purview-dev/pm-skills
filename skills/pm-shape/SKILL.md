---
name: pm-shape
description: Shape an uncertain idea into an evidence-backed decision and independently useful roadmap slices; not implementation planning.
---

# pm-shape

**Outcome:** Verify the brief contains evidence, distinct options, decision/rationale and actionable slices with Done when; verify the chosen disposition.

Turn one idea into a decision. The brief is written after every answer, so
the discussion survives compaction and can be resumed in a later session.
This skill decides **whether** and **what**; the design handoff skill
decides **how**.

Read `<pm-setup skill>/references/rules.md` and
`<pm-setup skill>/references/workflow.md` once per session; apply
`<pm-setup skill>/references/orchestration.md` and the configured PM root. Read as applicable: `<pm-setup skill>/references/edits.md`.

## Guard

- If `<PM root>/config.md` is missing: `No managed PM state at <PM root>. Delivery planning is not initialized.`
  Stop.
- If a workflow is active, do not shape. Run `pm-park` in capture mode with
  `Discuss: yes` and reply with its one line (Non-interruption rule 5).
- Do not change `NOW.md`, except through `pm-checkpoint` in step 9.
- If the idea belongs to another session, leave its item and files
  unchanged. Capture the request separately with `pm-park` and stop.

## Input

One of: the idea in the user's words, an inbox file, a brief, or a roadmap
ID. If none is given, list inbox files with `Discuss: yes` first, then the
newest others, and ask with the question tool: `Which idea should we
shape?` with up to 3 of them as options (title and capture date in each
label).

## Steps

1. **Open the brief.** Use the existing brief if the source has a `Brief`
   path, and continue from its first empty heading or its `## Open
   questions`. Otherwise create
   `<PM root>/briefs/<R-NNN or YYYY-MM-DD>-<slug>.md` with the **Brief**
   headings from `<pm-setup skill>/references/formats.md`, `Status: shaping`, `Origin: <inbox
   file | roadmap ID | user request>`, and the idea copied verbatim under
   `## Original idea`. For an inbox file, set its `Brief:` to this path.
   Write the file now.
2. **Ground it in evidence.** Before asking anything, read `VISION.md`,
   `STRATEGY.md` and `ROADMAP.md`; search `LOG.md`, inbox, briefs and
   research for related decisions and evidence, not entire histories.
   Consult the relevant specification requirements/decisions and code. Reuse settled answers. For a `Kind: bug` file, treat `## Reproduction` as the evidence
   of the problem. Write what you find under `## Who and evidence` and a
   first draft of `## Ramifications`, with paths. State immediately if:
   - the idea, or a close variant, was dropped before (quote the `LOG.md`
     line and its reason),
   - it overlaps a roadmap item or another brief,
   - it matches `Out of scope` or `Not doing`,
   - the code already does it, fully or partly,
   - it contradicts an accepted ADR. Read the accepted ADR titles in the
     decisions folder (`<pm-setup skill>/references/rules.md`: **Read before deciding**); a
     missing folder means none.
3. **Explore.** Use supplied facts and delegated reversible choices; mark
   assumptions and unresolved material questions (orchestration.md). Ask
   only material questions the brief still needs after checking canonical
   decisions; link the existing decision instead of copying its Q&A. Use the question
   tool, one decision at a time (up to 4 independent ones in one prompt).
   Draft answer options from step 2. Write each answer to its heading
   before the next question. Cover, in this order, and skip what is
   already known:
   1. The problem and who experiences it.
   2. What happens today without it, and how often.
   3. The outcome that would show it worked.
   4. The smallest version that would still deliver that outcome.
   5. Constraints: deadlines, budget, technology, people.
4. **Diverge.** Write at least three options under `## Alternatives
   considered`: do nothing, the smallest version, and the full idea, plus
   any meaningfully different approach found in step 2. In a .NET
   project, if the idea needs something a Purview project covers (see
   the `pm-purview` description), run `pm-purview` (check mode) and add
   any surviving recommendation as an option. For each, give
   outcome/value, effort (S, M, or L), main cost and risk, reversibility,
   and supporting evidence or explicit assumptions. Avoid cosmetic variants.
   Mark the recommendation and strongest counterargument. If a material
   uncertainty determines the choice, propose the smallest time-boxed
   experiment with a measurable success/failure threshold before committing.
5. **Challenge.** Apply the risk-scaled Challenge protocol to the recommended
   option and to the user's own framing. Write each challenge under
   `## Challenges and answers` as a concrete claim with evidence. Resolve each
   material challenge from evidence and existing decisions first; ask only
   about unresolved choices, for example:
   `Billing per tenant needs a tenant_id on 4 tables (src/db/schema.ts).
   Ship single-tenant billing first?` with the options `Ship the smaller
   version (recommended)` and `Keep the full scope`. Write the answer and
   its reason before the next challenge.
   When the idea or the recommended option contradicts an accepted ADR,
   ask only if the conflict is unresolved:
   `ADR-NNN <title>
   (accepted) says <X>; this idea needs <Y>. How should we continue?` with
   `Change the idea (recommended)`, `Keep it; design supersedes ADR-NNN`,
   and `Explain ADR-NNN`. This skill never runs `pm-adr`: shaping decides
   whether and what, and the design stage supersedes the ADR.
6. **Ramifications.** Complete `## Ramifications` as a table with the
   columns `Area | Effect | Mitigation` for material effects only; use
   `No material ramifications found` when none apply. Consider every
   Challenge protocol area without creating empty rows. List affected
   roadmap IDs as dependencies.
7. **Converge.** Write the chosen proposal, rationale and observable
   `## Done when`. Break large or multi-outcome ideas into the smallest
   independently valuable, demonstrable slices; each names its outcome,
   scope/non-goals, dependencies, owner, size and repeatable check. Order
   by dependency, risk reduction and value; identify the first usable
   increment and defer optional scope. Trace each slice to the agreed outcome.
   Keep a single simple idea as one
   item; avoid speculative task lists, horizontal layers and duplicate work.
   Record these in `## Size and slicing`. Propose `Serves`, `Milestone`, `Owner`, and
   `Depends on`. Anything still undecided goes under `## Open questions`.
8. **Decide.** If the requested outcome and scope are already explicit,
   apply it after checking material constraints; otherwise ask one choice question: `What should happen to "<title>"?`
   When the source is a roadmap ID, include `R-NNN <title>` and its
   milestone and add `Explain <ID>`. Offer the recommended outcome first,
   then the three most plausible
   others from: `Add to Next`, `Add to Later`, `Build it now`, `Keep it
   parked`, `Drop it`. Recommend from the evidence: a strategic change
   (new milestone, vision change) is `Keep it parked` plus a
   `pm-strategy` recommendation, flagged as `SCOPE CHANGE:`.
9. **Apply the decision.**
   - **Add to Next / Add to Later:** create one roadmap item per slice with
     new IDs (`<pm-setup skill>/references/rules.md`: Shared definitions), `Status: ready`, and `Brief:` set to the
     brief path. If the brief has a date name, keep it; do not rename it.
     Next goes in dependency order; apply the shared Full Next rule once,
     asking only if displacement is a material unresolved decision. Delete the
     inbox file, if any. Set the brief `Status: on roadmap (<IDs>)`.
   - **Build it now:** add it to the top of Next as above. If `NOW.md` is
     idle, run `pm-next` for it. If an item is active in this session, ask:
     `<active ID> <active title> is active. Switch to "<title>"?` with the
     options `Queue it first in Next (recommended)` and `Pause <active ID>
     <active title> and switch`.
     On switch, run `pm-checkpoint` (switch), move this item back above the
     paused item, then run `pm-next`.
   - **Keep it parked:** keep the inbox file (create one in the Inbox file
     format if the idea came from the user directly), set `Discuss: no`
     and `Brief:` to the brief path. Set the brief `Status: parked`.
   - **Drop it:** append to `## Dropped` in `LOG.md`:
     `- <date> <title>. Reason: <one line>. Brief: <path>.` Delete the
     inbox file. Set the brief `Status: dropped`.
10. Write the decision, date, and reason under `## Decision`, and set
    `Updated`. When the user chose `Keep it; design supersedes ADR-NNN`,
    the line ends `Supersedes ADR-NNN <title> in design.` If the decision rejected an earlier strategy line, append
    to `## Decisions` in `PRODUCT-DECISIONS.md`.
11. **Commit** the PM state (`<pm-setup skill>/references/commit.md`: Committing PM state), with the message
    `docs(pm): shape <slug>`.

If the user stops partway, the brief keeps `Status: shaping` with the
remaining questions under `## Open questions`; the next `pm-shape` run on
it continues from there.

## Output

```markdown
## Shaped: <title>

- Brief: <path>
- Decision: <Added <ID> <title> to Next | Added <ID> <title> to Later | Building <ID> <title> | Parked | Dropped | Paused with <n> open questions>
- Size: <S | M | L, sliced into n>. Serves: <V lines>. Milestone: <M | none>.
- Challenges: <n> raised, <n> changed the idea

## Next

- <Next outcome, status and observable check; omit if none>

## Note

- <commit result>
```
