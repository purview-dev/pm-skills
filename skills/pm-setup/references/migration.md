# Migration protocol

Use for upgrades, external workflow imports, and existing projects. A
migration is not delivery, a specification baseline, or approval of a
legacy decision. Keep the original files and history.

## 0. Lifecycle: install, update, migrate, repair, verify

"Update pm-skills", "upgrade everything", "fix the planning tools" and the
upgrade gate all arrive here. Decide which of these the repository actually
needs; the user never names one.

| Operation | What it means |
| --- | --- |
| Install | pm-skills is not in the repository yet: agent file section, skills, PM root |
| Update | installed skills, scripts, managed section, packages or adapters move to a newer release |
| Migrate | PM state, configuration or artefacts change shape between incompatible versions |
| Repair | a managed component is missing, stale, inconsistent or half-applied |
| Verify | the installation is complete, consistent and compatible end to end |

One request may need several. Do them in dependency order — skills, then the
managed section, then `Rules version`, then PM files, then the export, then the
docs site — and validate each transition before the next.

**Coordinated compatibility.** The framework is one installation, not a set of
independent files. After the skills, check the whole set together: managed
section and `Rules version`; PM files against the current file format
(`pm-lint`); the export's `schemaVersion` against `${PM root}/planning.json`
(`pm-export check`); the installed `@purview-dev/pm-docs-site` against that
schema (`pm-docs-site check`); `.gitattributes` and the merge driver; installed
packages. When an update moves the export schema, refresh the export and bring
a docs site to a compatible release in the same operation. Never report an
update complete while a component it just invalidated is left incompatible and
unresolved: finish it, or name that component, why it cannot move and the
smallest step that would fix it.

**Idempotent.** Running it twice changes nothing the second time. A
same-version refresh happens only for genuinely different managed content —
not for line endings, formatting, version metadata drift or a half-applied
run, which are each repaired for their own reason. When nothing needs
changing, say `current` and write nothing; never propose a same-version update
that would rewrite the same bytes.

**Transactional.** Assess before writing; identify the exact target files;
snapshot their bytes outside the checkout; apply in dependency order; validate
after each consequential step; on a partial failure restore only the paths this
operation wrote and leave unrelated work alone. Broad resets, `git checkout .`,
`clean`, `stash` and force pushes are never the recovery. Record what was
written so a retry can resume instead of restarting.

**Preserve the user's.** Keep instructions outside the markers, repository
configuration, specifications, ADRs, requirements, planning history, active
items and checkpoints. Do not keep an obsolete framework default because an
older install wrote it: inside the markers is managed content.

## 1. Assess (read-only)

Run the bundled inventory from the repository root:

```bash
bun <pm-setup skill>/scripts/assess.ts --root .
```

Use repeated `--source <repository-relative path>` for additional
documents and `--pm-root <directory>` only to evaluate a proposed root.
The script reads known layouts, agent markers, versions, PM state,
legacy handoff rows, export and known site manifests. It reports counts
and paths, never document contents. It does not install or import.
Exit codes: 0 no detected blockers; 1 blockers; 2 usage or failure.
An exit 0 is not approval or proof of compatibility. The inventory is
bounded; inspect incomplete results, custom layouts and plugin installs
manually. Without Bun, use the same checklist read-only; state the limitation.

Resolve conflicting PM roots, unsafe targets, duplicate markers, incomplete
state, newer rules, Git operations and unmerged entries before applying.
Dirty files, the owning active item and suspended/paused checkpoints are
not blockers. Apply in the main **worktree**, regardless of its current
branch; a feature branch in that worktree is valid. Never switch branches
or delete checkpoints to clear a blocker. Foreign/unknown active claims
require coordination with the owner; assessment remains read-only.

## 2. Prepare a reviewable migration plan

Record the current commit, source framework/layout and version (or unknown),
the target version, PM root, originals to preserve, exact proposed paths
and changes, unresolved mappings, validation commands and rollback scope.
Identify instructions from the former framework that might activate in
parallel; review their actual behavior with the user. Do not remove
anything outside managed markers without separate explicit approval.

### Scoped upgrade during implementation or discovery

A tooling upgrade can be requested explicitly or through the resume upgrade
gate. Wait for the owning executor/interview to reach a safe boundary
(no in-flight edits or delegated writers), not for the item to finish.
Record its item, stage, session, plan and next incomplete task (or the
discovery question ID and open question); keep NOW, STACK, PAUSE, the
decision journal, task checklists and approvals intact. Do not complete,
park, push/pop, mark verified, or re-claim work to enable migration.
Structural imports or product decisions are separate operations and must
wait for their normal ownership and approval gates.

Before writes, record HEAD, branch, Git status, staged changes and
unstaged changes, including untracked paths. Identify the exact files
and Git configuration keys the migration will write. For every target
capture its current bytes (including absence), index entry, and mode;
keep snapshots outside the checkout in a private temporary location.
For dirty targets review the proposed patch against the current working
copy, not HEAD; preserve existing edits outside the approved hunks.
Routine explicit setup authorises a refresh of the managed rules: text between
the markers is managed content, never a user edit, so a difference there is a
stale copy and is replaced without asking. A pre-existing user edit outside the
markers, or a config field setup does not own, that the migration would
replace is different: show it and obtain specific approval; unresolved overlap
blocks that write. Do not change the index or sweep unrelated staged work.
Recheck
HEAD, ownership, target snapshots and relevant Git configuration before
writing; if changed, stop and re-assess. For a new install without a
committed baseline follow normal setup; migration assessment requires
an existing baseline. Do not require new commits, stash, or checkout.

Validate migration-only differences against snapshots, and confirm that
all pre-existing staged and unrelated working changes remain. Include any
necessary export refresh or docs-site upgrade as explicit scoped targets
in the plan. If regeneration would erase unrelated work or a producer
does not support safe scoped edits, stop and resolve that overlap.
When validated, resume the exact recorded item/stage or open question.
If changing the active executor, obtain separate agreement to stop the
old executor at the boundary, check the existing plan and completed tasks
against native execution prerequisites, and continue from the first
incomplete task. Do not repeat completed work or fabricate new receipts.

A commit is not required for setup or resume. If authorised and every
listed path started clean, execute
`git commit --only -m "chore: upgrade pm-skills" -- <exact tracked paths>`
(after explicitly adding any new migration-only files). Do not stage or
commit paths with pre-existing edits automatically, or use a bare
`git commit` when unrelated changes may be staged. Keep each imported
group small enough to review.

## 3. Translate, don't assume

| Source | Map to | Preserve / review |
| --- | --- | --- |
| pm-skills pre-v25 | Native handoff table, existing PM files | All IDs, branch claims, existing output paths, ADRs, plans |
| pm-skills v25 | v26 product book and export | Existing requirement IDs, history, approved statuses |
| Spec Kit constitution | ENGINEERING.md and ADRs | Principles, provenance, scope and checks |
| Spec Kit feature specification | Product requirements or a shaped brief | Requirements and scenarios; approval remains unknown unless evidenced |
| Spec Kit plan and tasks | Existing design/plan references, or roadmap candidates | Task order and completion evidence; no automatic completion |
| Legacy Superpowers design/plan | Reference existing design/plan files | Paths, approval evidence, task history; no new dependency |
| OpenSpec current specs | Product areas and requirements | Intended versus observed behavior, scenarios and provenance |
| OpenSpec change/archive | Proposed changes or dated history | Add/modify/remove distinctions; archival is not release evidence |
| Kiro or GSD | Requirements, design, context, plan and verification references | User decisions, original paths, evidence |
| Existing application | pm-discover findings, then pm-specify | Observed behavior vs intended behavior; regressions as bugs |
| Existing Markdown | pm-specify import | Original files, sections, qualifications, source and status |

These are semantic mappings, not a mechanical conversion contract.
Use `pm-specify import` for product requirements, `pm-adr import` for
compatible ADR files, and pm-engineering, pm-shape and pm-item for
explicitly selected principles and delivery items. Preserve the source
path, source ID, section, and version/commit for each imported decision.
Assign PM IDs only where absent; keep a stable source-to-target crosswalk
in the import log or requirement history. Reuse the crosswalk on repeat
imports, flag changes and contradictions instead of creating duplicates.
Never assume a checked box, archive marker or a commit means verified
or released. Do not fabricate user answers or acceptance criteria.

## 4. Apply only the approved scope

For structural imports or unresolved overlap, obtain exact plan approval.
Routine explicitly requested refreshes need no second approval. Run
pm-setup for scoped rules/handoff changes; retain custom rows and paths.
Known legacy execution alternatives (including executing-plans in the
execute row) are native migration candidates, not automatically approved.
Run pm-init only if the target lacks PM state and the user wants it.
Use the named import skills for the selected material; pm-setup itself
does not write product requirements, move files, import or delete anything.
A new source or materially changed mapping needs a new approval.

For an older export, run a full `pm-export write` before the next
targeted refresh. Check the docs-site package supports the new schema
before changing the export; coordinate its upgrade in the same approved
migration. Do not hand-edit the derived JSON. Existing v25 product books
remain valid; fill in v26 criteria and delivery links as scope is agreed.

## 5. Verify and finish

Re-run assess and compare the inventory. Review the exact git diff;
ensure original documents, custom instructions, IDs and unrelated work
remain intact. Run pm-lint, pm-export check and, if installed, the docs
site check/build. Reconcile unresolved mappings and confirm pm-resume
would report the correct next action without losing the open question.
Inspect its inputs read-only; invoke pm-resume only when the owner elects
to resume (it may consume a pause file).
Record the migration commits and validation outcomes. Do not claim
verification if commands are unavailable or failed.

## 6. Rollback

Stop before further PM edits if validation fails. For unapplied work,
leave files untouched. For uncommitted migration-only changes, inspect
the migration-only diff against the exact pre-write snapshots, not HEAD.
Restore only migration-owned hunks or pre-write bytes and configuration
when the post-write state is unchanged; if concurrent edits occurred,
stop and agree an inverse patch. Preserve the index, unrelated edits and
new files. Ask before removing newly created migration files. Never run a broad reset, clean,
stash, or force-push. For committed migration, review and revert the
specific migration-only commits in reverse dependency order using the configured Git
workflow, then regenerate derived exports and restore a compatible skill
and docs-site version. Never revert unrelated or subsequent user changes.
If later edits depend on the migration, plan a forward repair instead.

Report the rollback/repair result, preserved source paths, any unresolved
conflicts and one next action.
