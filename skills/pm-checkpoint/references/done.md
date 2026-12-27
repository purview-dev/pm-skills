# pm-checkpoint done

**The spec's ADRs** (`<pm-setup skill>/references/formats.md`: ADR): read every `ADR-NNN` ID
in the file named by `Spec` in `NOW.md`. With no `Spec`, or no IDs in
it, skip this check and write no ADR line. Look for each ID's
`ADR-NNN-*.md` file in the decisions folder of the worktree that holds
the item's branch, committed or not, and then, when the main worktree
is another worktree, in its decisions folder, where `pm-adr` writes
(ADR-010). When an ID is in neither, stay in `pause` and list `ADR-NNN
named in <spec> has no file.` Otherwise:

- **Principles check** (ADR-013): changed files are `git diff
  --name-only --diff-filter=d <PM base>...HEAD` in the worktree that
  holds the item's branch, excluding the PM root. Read `ENGINEERING.md`
  from the **PM base**. A missing file, or no principle whose `Applies
  to` is `all` or matches a changed file, is the Note `Principles: none
  apply.` Otherwise, for each matching principle with a
  `Check: <command>`, the command runs in the item's worktree, in the
  shell the session uses; a non-zero exit, or a command that cannot run
  (not found; in PowerShell `$?` is false while `$LASTEXITCODE` may stay
  0), keeps `done` in `pause` with nothing written, listing
  `EP-NNN <title>: <command> failed (exit <n>).`, or
  `failed (not run: <error>).` for a command that cannot run, with the
  last 20 lines of output — run every matching command check before
  stopping, so every failure is listed at once. The `Check: review`
  principles wait for **Principles review**, which runs only when every
  command check has passed and **Check before writing** has passed.
- **Check before writing** (ADR-010). A capture is an uncommitted inbox
  file, decisions-folder file, or `RISKS.md`, written mid-workflow by
  `pm-park`, `pm-bug`, `pm-risk`, or `pm-adr`. Captures never stop the
  close. Stop, with nothing written, only when the PM branch and its
  remote have diverged, or when either worktree has another uncommitted
  PM path (`NOW.md`, `ROADMAP.md`, `LOG.md`, `STRATEGY.md`,
  `ENGINEERING.md`, a brief): the record must start from committed
  state. Captures in the item's worktree are swept into this commit.
  Captures in the main worktree, when it is another worktree, stay
  there: add the Note `<n> captures
  uncommitted on <main worktree's branch>: <paths>. The next PM commit
  there carries them.`
- **Principles review** (ADR-013): for each matching principle with
  `Check: review`, read the diff of the matching files against `Rule`;
  each break found is the Note `EP-NNN <title>: <file> <finding>` and
  one inbox file by `pm-park` (`agent` mode, `Kind: tech-debt`,
  `Affects: <ID>`, `Source: agent (<ID> done)`). Its inbox file is a
  capture (ADR-010), swept into this commit or named in the captures
  Note as **Check before writing** says. A review finding never blocks.
  Record the principles result as one Note:
  `Principles: <n> command checks passed, <m> review findings.`
- **Deferred review findings** (before the record): the executor's ledger
  or review output is the scratch file the workflow stage leaves for its
  branch reviews, whatever framework wrote it. When it records findings a
  review marked minor, cosmetic, or deferred, run `pm-park` in `agent`
  mode once for each review that has them, before the Completion record
  is written: `Kind: tech-debt`, `Affects:` the paths its findings name,
  `Related:` this item and every item the review names, and its `## Idea`
  one bullet per finding as `<file>:<line> <finding>`. Captures in the
  item's worktree are swept into this commit; the ones it leaves in
  another worktree are named by **Check before writing**. Then delete
  that scratch workspace, so the next item does not inherit it, and list
  every parked path in the output `Note`. Nothing is parked when there is
  no ledger or review output, or it records no deferred finding.
- **Choose the commit worktree** (`<pm-setup skill>/references/commit.md`: Completion rides the branch).
  Fetch first: the record starts from the **PM base**. When the item's
  branch is the PM branch, run **Pull latest** and write it in place.
  Otherwise compare the branch with the **PM base** (`git log
  --oneline <PM base>..HEAD`). When the branch is ahead of the PM base
  only by its own PM commits (the claim, captures, ADRs, export refresh,
  and checkpoints this item wrote), apply the record to the item branch's
  current contents (`git show HEAD:<PM root>/<file>` or the checked-out
  files) and write and commit them in the worktree that holds the item's
  branch. When the PM base holds PM commits the branch lacks, start from
  the **PM base** version of `LOG.md`, `NOW.md`, `ROADMAP.md`,
  `STRATEGY.md`, `ENGINEERING.md`, and the brief (`git show <PM
  base>:<PM root>/<file>`), reapply the branch's own changes to those
  files, then apply the record. The PM-base read exists to avoid reverting
  PM state gained after the branch was cut; it is never a licence to
  replace the branch's files wholesale, which would drop the item's ADRs,
  captures, and export refresh.
- Append to `## Done` in `LOG.md`:
  `- <date> <ID> <Title>. Milestone: <the Milestone in NOW.md, or none>.
  Owner: <owner>. Plan: <path | none>. Result: branch <branch>.`
  `<owner>` is the `Owner` in `NOW.md`, or `agent` when it is missing.
  The branch is the durable locator: the finish step opens the pull
  request from it, so no PR number is written here.
- If the item has a brief, set its `Status: done`.
- **Accept the item's ADRs:** for each ADR with `Status: proposed` and
  `Item: <this ID>` that the spec names, or whose `Supersedes` names an
  ADR the spec names (a `pm-revise` replacement), apply `pm-adr accept`: its
  write steps only, changing only the `Status` line (no `pm-adr` output
  or commit), looking in both folders as above. An ADR in the worktree
  that holds the item's branch is accepted there, with the Note
  `Accepted ADR-NNN <title>.` An ADR found only in the main worktree,
  when that is another worktree, is accepted there, in place, and only
  after step 9's commit succeeds, so a failed close leaves it
  `proposed`; add the Note `Accepted ADR-NNN <title> in the main
  worktree; the next PM commit on <main worktree's branch> carries it.`
  The decisions folder is never read from the **PM base**. Leave every other ADR as it is, including a proposed ADR
  of another item that the spec only cites.
- **Record the Purview package** (ADR-014): when the `Note` in `NOW.md`
  holds `Purview package: <PackageId>`, search the item branch's
  manifests (`*.csproj`, `Directory.Packages.props`,
  `Directory.Build.props`, `global.json` for an SDK) for it. Not found:
  write nothing to `ENGINEERING.md` and add the Note `Purview package
  <PackageId> is not in a manifest; not recorded.` Found: apply
  `pm-engineering` `add technology` write steps only (no question,
  output, or commit): `Kind: library` (`tool` for an SDK found in
  `global.json`), `Version` from the `PackageReference` or the central
  `PackageVersion` in `Directory.Packages.props`, `Reason` the first
  sentence of `## Decision` in the ADR whose `Item` is this ID and that
  names the package (accepted or still proposed), else `Adopted through
  <ID> <title> (pm-purview).`, `Decision` that ADR, or `none` when there
  is none, `Source` the path of the manifest that holds the
  `PackageReference` (or `global.json` for an SDK), even when the
  version comes from `Directory.Packages.props`, `Added` today. An existing
  `### <Name>` entry of that name gets only its `Version` changed. Add
  the Note `Recorded <PackageId> <version> in ENGINEERING.md.`
- If this item is the last open item of its milestone (no other item
  with that `Milestone` in `NOW.md`, `## Next`, or `## Later`), ask one
  choice question unless the milestone closure is already authorised and
  its exit criteria are evidenced (then record completion directly): `All <M> <Name> items are done.
  Mark the milestone done?` with the options `Mark it done
  (recommended)`, `Leave it for pm-strategy`, and `Explain <M>`. On
  mark, set `Status: done (<date>)` on its `### <M> <Name>` block in
  `STRATEGY.md` and append to `## Decisions`:
  `- <date> <M> <Name> complete. Why: <exit criteria evidence>.
  Rejected: none.` When the exit criteria cannot be checked from the
  repository, recommend `Leave it for pm-strategy` instead.
- Set `NOW.md` to idle: `Status: idle`, every other field empty,
  `## Done when` and `## Checkpoint` empty.
- If items in Next list this ID in `Depends on`, name the ones now
  claimable as a Note.
- The next action is the `finish` skill from the Handoffs table: it
  pushes this branch and opens the pull request, so the completion
  commit is part of it. Read `## Landing` in `config.md`: `Merge: auto`
  is standing authority to invoke the finish skill automatically in
  every interaction mode, within that landing policy; with `Merge: manual`
  or a missing section, apply the interaction and external action gates
  in `<pm-setup skill>/references/interaction.md` before invoking it, and
  invoke only if authorised, otherwise report and wait.
- After `Merge: auto` lands the item, `pm-ship` switches to the PM
  branch, runs PM sync, and deletes the item branch; the session is on
  the PM branch with no item active. If the finish step returns
  `pending`, `awaiting-review`, or another blocker, stay on this branch
  (`<pm-setup skill>/references/branch.md`: Feature branches, rule 5),
  do not switch, and add the Note `Stay on <branch> until its pull
  request merges; pm-next starts the next item from the PM base.` Do
  not claim another item while landing is incomplete.
- End this item's working context here. Once landing reaches the requested
  terminal stage, continue a bounded authorised batch from RUN.md using
  only fresh item context. Otherwise report the next eligible action on
  the PM branch; follow `<pm-setup skill>/references/context.md` and orchestration.md.
