# Migrating to pm-skills

This guide applies to existing pm-skills projects, other specification
workflows and repositories that have never used structured planning.
Migration is additive by default. The original documents and Git history
remain available, and nothing is assumed approved simply because it was
written by an agent or found in a legacy plan.

## Start here

From the target repository, establish a reviewable baseline:

```bash
git status --short
git rev-parse HEAD
```

Install or update the pm-skills using your normal skills CLI, then ask
your coding agent (existing uncommitted installation or implementation
changes do not have to be committed first):

> Run pm-setup assess. Show the migration inventory, blockers, proposed
> changes and rollback plan. Do not change any files.

Alternatively run the bundled script, substituting the installed skill
path for the placeholder:

```bash
bun <pm-setup skill>/scripts/assess.ts --root .
```

To include an additional repository-relative directory or file (use forward slashes), repeat
`--source`. To assess a different proposed PM root, pass `--pm-root`.
The assessment does not install, write, move files, commit or contact a
remote. It reports detected layouts, versions, paths, counts, possible
instruction conflicts, legacy handoffs, active work and blockers.
It deliberately does not print the contents of source specifications.
The scan is bounded and cannot discover every custom layout or plugin.

A conflicting root, malformed managed section, unsupported newer version,
unmerged index, in-progress Git operation or foreign active claim must be
resolved before applying. Dirty files, an owned active item, and paused
or suspended checkpoints are supported. Stay on your current branch in
the main worktree; do not commit, stash, finish, or park work just to upgrade.

An update during delivery or discovery is maintenance and runs in place: on
the current branch, beside the active item, at any point that is not
mid-write. Review the exact write targets and keep snapshots of pre-existing
working bytes and staged state; overlapping edits inside the managed markers
are stale managed content, while your own edits outside them are preserved.
Apply only the approved setup changes, refresh the export if the update moves
its schema, move a docs site the new schema invalidates to a compatible
release, and validate against that snapshot. The workflow resumes the same
item, stage, next task or open question. No structural imports occur
implicitly.

## Existing pm-skills installations

### v24 or earlier to v26

1. Keep the owning session's item and checkpoints; the update runs in place on
   your current branch, so the workflow does not have to stop.
2. Record the current commit, rules and installed skills versions.
3. Update skills, then run the assessment again.
4. Run pm-setup and review its exact managed-section and config changes.
5. Approve only known legacy handoff replacements, including execution alternatives; preserve
   custom rows, custom output paths, historic specs, plans and ADRs.
6. If an export exists, check the documentation site is compatible,
   then run a full pm-export write to regenerate schema 7.
7. Run validation and confirm pm-resume identifies the correct next action.

No external workflow installation is required. Historical directories
can remain in their original locations. Separately review old agent
activation instructions and remove them only with explicit approval.

### v25 to v26

Upgrade the skills and managed rules using pm-setup. The current product
book remains valid. Do not rewrite all existing requirements to force
new fields: enrich them as they are reviewed for delivery.

- Preserve PS identifiers, approved status, decisions and exclusions.
- Add dependencies, sources, delivery-item links and acceptance criteria
  when these become known and agreed.
- Do not mark prior completed work verified without applicable evidence.
- Run pm-export write once without targeted refresh; schema 7 adds the
  product specification and evidence projection.
- Upgrade pm-docs-site to a version that reads schema 7
  (0.1.0-pre.13 or newer compatible release). The upgraded site reads
  schema 6 as well.

If the current installation already uses rules 26, rerunning assess is
still useful: subsequent prereleases can improve migration guidance
without changing the rules number.

## Migrating from another workflow

Frameworks differ by version and configuration; the paths below are
common candidates, not a guarantee. Supply custom locations explicitly.

| Source | Inspect | Destination |
| --- | --- | --- |
| Spec Kit | .specify/memory, specs/ feature files | Principles/ADRs, product requirements, briefs, designs and plans |
| Superpowers | docs/superpowers/specs and plans, agent instructions | Existing design/plan references; native handoffs |
| OpenSpec | openspec/specs and openspec/changes | Product requirements, proposed changes, source history |
| Kiro | .kiro/specs | Requirements, acceptance criteria, designs and tasks |
| GSD | .planning | Vision, roadmap, context, decisions and verification references |

Run pm-setup to install the native rules after reviewing conflicts.
Initialize PM state only if it is absent and you want durable planning.
Then ask the agent to run pm-specify import for the selected product
requirements. For design-only or delivery artefacts, preserve references;
use pm-shape or pm-item only when you explicitly want delivery work.
Import compatible architecture decisions through pm-adr import and
use pm-engineering to record selected principles and checks.

An imported user decision may be agreed when affirmative evidence exists;
otherwise mark it proposed, deferred or unresolved. Preserve the exact
source path, section and ID. Keep a mapping of source identifiers to new
PM identifiers, so repeating a migration cannot silently duplicate them.
Review a changed source as a revision, not a fresh approval.

Do not run competing orchestration workflows in parallel during migration.
Keep archived sources and custom handoffs until you explicitly decide how
to retire them. No imported artefact is automatically an implementation
or release.

## Existing application without a specification

Start with pm-discover to inspect actual behavior, tests and contracts.
Keep observed behavior distinct from intended behavior, assumptions and
defects. Use pm-specify to reconcile what should be true with the user.
For a small fix or exploratory build, no full specification or PM setup
is necessary.

## Existing Markdown specification (for example, Galley)

1. Place or copy the documents into a repository-relative source folder,
   keeping the originals unchanged.
2. Run pm-setup assess with that folder as an explicit source.
3. Run pm-specify import. Ask for a coverage map and source crosswalk,
   not a new roadmap.
4. Reconcile conflicts, caveats, exclusions and unresolved questions
   one decision at a time. Preserve numerical values and qualifiers.
5. Review the baseline for the agreed scope, and run pm-analyse.
6. Only when you want implementation, select an approved delivery slice
   through pm-strategy or pm-shape.

## Validate and recover

After approval and scoped application, review the diff and repeat the
assessment. Run pm-lint, pm-export check, and the docs-site check/build
where installed. Check the persisted inputs to pm-resume for the existing
open question or next action; run it when the owner chooses to resume. Record any checks that cannot be run.

For rollback, use exact pre-write snapshots (not HEAD) and migration commit IDs.
Restore only migration-owned uncommitted changes, preserving staged and
unstaged work, or revert the specific migration
commits after reviewing later edits. Regenerate derived exports with the
compatible tools. Never reset the entire repository, delete legacy
documents, or force-push to undo a migration. If other work now relies on
the new state, prefer an explicitly agreed forward repair.

For the agent's detailed assessment and application contract, see
[Migration protocol](../../../skills/pm-setup/references/migration.md).
See also [Upgrading](Upgrading.md) and
[Product discovery and delivery](Product-Discovery.md).
