---
name: pm-next
description: Use when the user intends to start a tracked item in ordinary language or a bounded authorised run selects its next eligible item. Checks the first claimable roadmap item is still the right one, pulls the latest PM branch, moves to the item's feature branch, claims it there, writes NOW.md, and hands off to the design skill with its brief.
---

# pm-next

Claim the next roadmap item on its own feature branch and start its
design. Writes only `NOW.md` and `ROADMAP.md`.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow their Shared definitions, Challenge protocol,
Persistence, Asking the user, and Communication contract; the Non-interruption rules are in `workflow.md` too, the edit rules are in `<pm-setup skill>/references/edits.md`, and the branch and commit rules are in `<pm-setup skill>/references/branch.md` and `<pm-setup skill>/references/commit.md`. PM root is its
`PM state directory` setting (default `planning/`).

## Guard

- Apply `<pm-setup skill>/references/orchestration.md`: route ordinary
  requests, enforce scope, and for a batch select only the next eligible
  authorised ID in RUN.md. Never claim automatically on a status query.
- A maintenance item — a dependency, tooling, CI, documentation or docs-site
  upgrade — is not claimed here: it runs in place, on the current branch, with
  no `NOW.md` write (the proportionality rule file).

- Before step 1, run the upgrade check: compare `Rules version` in
  `config.md` with `<pm-setup skill>/version.txt` and follow the recovery-aware upgrade check as `pm-resume` does. Do not claim an item while the rules are older than the skills,
  unless the user accepts `Continue on v<old>` and the `Upgrade debt` Note
  is written.
- If `<PM root>/config.md` or `NOW.md` is missing: `No managed PM state at <PM root>. Delivery planning is not initialized.` Stop.
- If `NOW.md` lacks the schema fields (see pm-resume), say it is malformed
  and stop.
- If `<PM root>/STACK.md` has an entry, continue: add the Note `Stacked:
  <ID> (<stage>); suspended work is preserved.` so the suspended
  work is not forgotten.
- If the current branch has an unmerged completion (a `## Done` line in
  `LOG.md` whose `Result: branch <branch>` matches the current branch, and
  the branch is not merged):
  - When the finish step has not pushed it (no upstream, or
    `git rev-list --count @{upstream}..HEAD` is not 0): with `## Landing`
    `Merge: auto`, the finish step is already authorised — resume it
    automatically (`pm-ship`), wait for the merge and PM sync, then retry
    this claim from the **PM base** when the request still covers the next
    item. With `Merge: manual` or a missing section, use recovery.md:
    resume the finish step only when explicitly authorised, otherwise
    offer it; after it lands, stop on the PM branch and do not claim
    another item unless the user asked to continue.
  - When it is pushed, it is a **Pending pull request**: with `Merge: auto`,
    resume the finish step automatically and wait for the merge and PM
    sync before retrying the claim; if landing returns `pending`,
    `awaiting-review`, `blocked`, or `error`, report it and stop on the
    branch without claiming. With `Merge: manual` or a missing section, an
    explicitly authorised separate item may continue, but a bounded
    landing run waits for its terminal stage and sync. Do not switch to
    the PM branch. Step 6 cuts the new item's branch from the **PM base**,
    leaving this one to its review (`<pm-setup skill>/references/branch.md`:
    Feature branches, rule 5).
  A completion rides its branch, and a new item waits until its required
  terminal boundary is satisfied.
- If a workflow is active, apply Non-interruption rule 4 and stop.
- If `Status: active`, stop. Ask: `<ID> <title> is active. What should
  happen to it?` with the options `Resume <ID> <title> (recommended)` (run
  `pm-resume`) and `Pause <ID> <title> and switch` (run `pm-checkpoint`
  switch, then this skill).
- If the user named an ID, it must be in `## Next` or `## Later` and be
  claimable apart from its position; otherwise say which condition fails
  (owner, status, or which `Depends on` ID is not done) and stop. A named
  item in Later moves to the top of Next first (Roadmap order and edits).
- If Next has no claimable item: `Nothing in Next is claimable.` List the
  reasons per item (owner `user`, blocked, dependency not done), then
  recommend `pm-review`, or the user task that unblocks the most items.
  Stop.

## Steps

Steps 1 to 5 read and ask only. Their writes (split items, `Note:` lines,
brief answers) are applied in step 8, on the **Item branch**, so nothing is
written to the branch the session is leaving.

1. **Pull latest.** Fetch and find the **PM base** (`<pm-setup skill>/references/sync.md`).
   When the PM branch has diverged from its remote, run **PM sync**
   (`bun <this skill>/scripts/sync.ts pull`) first and show its line; when
   it stops, stop with its message and nothing written. Read `ROADMAP.md`, `LOG.md`, and `STRATEGY.md` from it
   (`git show <PM base>:<PM root>/<file>`), not from the current checkout,
   which may be a **Pending pull request**. Skip every item **Claimed on a
   branch** and name it in a Note: `<ID> <title> is on <branch>.`
2. Take the named item, or the first claimable item in `## Next`. Show its
   legend line, `R-NNN <title> (owner, size, status)`. List any
   `Owner: user` items above it under "For you".
3. **Check it is still the right item** (Challenge protocol, scaled). Ask
   only if a check fails:
   - It serves the `Current focus` milestone in `STRATEGY.md`, if one is
     set.
   - Its `Done when` is observable.
   - Its size is `S` or `M`.
   - An item of size `M`, or one with an unclear problem, has a `Brief`.
   - Nothing in `LOG.md` or the inbox since it was added contradicts it.

   On a failure, state the claim with evidence. Only if resolution is
   already explicitly delegated and non-material, record the supported
   decision and continue; otherwise ask one choice
   question: `<ID> <title> <failed check>. How should we start?` with the
   recommended fix first:
   `Shape it first` (run `pm-shape` on it), `Split it` (step 4), or
   `Pick <other ID>` (label each candidate `R-NNN <title>`); then
   `Start it as is`, plus `Explain <ID>`. Record a `Start it as is`
   answer as a `Note:` on the item with the reason.
4. **Split.** If its `Size` is `L`, or the user chose to split it, propose
   items of size S or M, each with its own `Done when` and new IDs from the
   ID rule. Ask one choice question: `Accept this split?` with the options
   `Accept (recommended)` and `Change the split`. Insert the parts at the
   top of Next in dependency order. If Next would then exceed the max in
   `config.md`, apply the **Full Next** rule (Roadmap order and edits) and
   say which item moved to Later. Then claim the first part.
5. **Ambiguity.** If the item is still ambiguous, state the assumption
   first, then ask a choice question: `<ID>: is this assumption right?
   <assumption>` with the options `Yes, that's right (recommended)` and
   `No, it's different`. Write the answer to the item's brief, if any, or
   as a `Note:`.
6. **Move to the Item branch** (`<pm-setup skill>/references/branch.md`: Feature branches). Name it from the
   `Branch name pattern` in `config.md` for the claimed ID and title.
   - When the user asked to stay on the current branch, stay, run **Pull
     latest** on it, and add the Note `Stayed on <branch> at the user's
     request.` When that branch is the PM branch, the claim and the item's
     work land on it directly.
   - When the current branch is already the **Item branch**, run
     `git branch --unset-upstream <Item branch>` when its upstream is the PM
     branch, then **Pull latest** on it.
   - When the **Item branch** exists, locally or on the remote, run
     `git switch <Item branch>`; when its upstream is the PM branch, run
     `git branch --unset-upstream <Item branch>` first, then **Pull latest**.
   - Otherwise run `git switch -c <Item branch> --no-track <PM base>`, so
     the item branch never tracks the PM branch. When the PM
     base was the local PM branch ahead of its remote, then run **PM sync**
     (`bun <this skill>/scripts/sync.ts release --root .`) from the item branch's worktree: the
     item branch carries those commits now, so the PM branch moves back to
     `<remote>/<PM branch>` and the pull after this item merges is a
     fast-forward under any merge method. Add its line as a Note (`Moved
     <n> PM commits from <PM branch> to the item branch.`). Without Bun,
     add the Note `PM sync skipped: Bun is not installed; <PM branch> keeps
     <n> commits this branch carries.`

   A dirty path outside PM blocks the move: apply Feature branches rule 4
   recovery; if unresolved stop without writes. Do not ask for a blanket
   commit. A failed pull follows recovery too.
7. Write `NOW.md` with the schema fields: `Status: active`, `Item`,
   `Session` (current branch), `Stage: design`, `Brief` (from the item, or
   empty), `Milestone` (from the item, or empty), `Serves` (from the item),
   `Owner` (from the item, or `agent`), `Size` (from the item),
   `Depends on` (from the item, or `none`), `Revisits` (from the item, or
   empty), `Note` (only when the item has one, or a `Note:` is held from
   steps 3 to 5), `Started` (today), empty `Spec` and `Plan`, and the
   item's `Done when` under `## Done when`. `Note` is the item's `Note`
   verbatim; a held note is appended to it as `<existing> <YYYY-MM-DD>:
   <held note>`, or is the whole `Note` when the item has none. Omit the
   `Note` line when there is neither. `## Done when` holds the item's
   checks only; a held `Note:` never goes under it. Leave `## Checkpoint`
   empty.
8. Remove the item from `## Next` in `ROADMAP.md`, and apply the other
   writes held from steps 3 to 5 (split items, brief answers); a held
   `Note:` is already in `NOW.md` (step 7). If it has a brief, set the brief's
   `Status: on roadmap (<ID>), active`.
9. **Commit** the PM state (`<pm-setup skill>/references/commit.md`: Committing PM state), with the message
   `docs(pm): claim <ID> <slug>`, on the **Item branch**. The claim must
   survive compaction, so commit before the handoff.
10. If SPECIFICATION.md exists, run the product tool context R-NNN to read
    the linked requirements and prerequisites; pass approved IDs, fingerprints,
    wording, acceptance criteria and constraints to design. If a product-linked
    delivery item has no explicit link or criteria, resolve that scope with the
    user and pm-specify before designing. Do not treat proposed/deferred requirements as implementation scope. Apply the interaction boundary before invoking the `design` handoff skill from the Handoffs table in
    `config.md`, passing the item title, `Serves`, `Done when`, and the
    brief path. Tell it the brief already records the problem, the
    alternatives, the challenges, and the ramifications, so it does not
    ask those again. Tell it the work happens on `<Item branch>`, which is
    checked out, so it does not create another branch. Start that stage
    from the item, its brief, and this output only; never carry an earlier
    item's conversation into it (`<pm-setup skill>/references/context.md`: Context budget). List the accepted
    and proposed ADRs (named references) from the decisions folder, or say
    there are none. Tell the design skill to read the ones its decision
    touches before proposing approaches, to record each architecture
    decision the spec makes with `pm-adr new` (or `supersede`), and to name
    the ADR IDs in the spec (`<pm-setup skill>/references/rules.md`: **Every design handoff**).

If the item has a `Paused checkpoint`, copy it under `## Checkpoint` and set
`Stage`, `Spec`, and `Plan` to the values recorded there (`pm-checkpoint`
`switch` starts it with them; an older one without them: `Stage` from its
`Next action`, and `Spec` and `Plan` from the paths it names). Then invoke that stage's skill instead
of design. When that stage is `design`, pass step 10's ADR instruction with
it. When it is `plan`, pass the principles and ADRs instead (`<pm-setup skill>/references/rules.md`: **Every plan handoff**).

## Output

```markdown
## Started

- Item: <ID Title>
- Branch: <Item branch> (from <PM base>)
- Brief: <path | none>
- Done when: <check>

## For you

- <user-owned item above it in Next: ID Title, Done when>

## Next

- <Next outcome, status and observable check; omit if none>

## Note

- <commit result, items on other branches, stayed on a branch, assumptions>
```
