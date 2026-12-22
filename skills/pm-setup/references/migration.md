# Migration protocol

Use for upgrades, external workflow imports, and existing projects. A
migration is not delivery, a specification baseline, or approval of a
legacy decision. Keep the original files and history.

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

Resolve conflicting PM roots, duplicate markers, incomplete state, newer
rules, active or suspended work and dirty worktrees before applying.
Do not force a checkout or delete checkpoints to clear a blocker.

## 2. Prepare a reviewable migration plan

Record the current commit, source framework/layout and version (or unknown),
the target version, PM root, originals to preserve, exact proposed paths
and changes, unresolved mappings, validation commands and rollback scope.
Identify instructions from the former framework that might activate in
parallel; review their actual behavior with the user. Do not remove
anything outside managed markers without separate explicit approval.

Use a committed baseline and a dedicated reviewable migration branch when
the repository's branch/PM policy permits it. Do not create or switch
branches automatically. If the PM root must remain on its configured PM
branch, use ordinary scoped PM commits and the configured review policy.
Keep each imported group small enough to review. Never overwrite another
session's files; check current HEAD/state again before writing.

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

Ask for approval of the exact plan. Run ordinary pm-setup for managed
rules and legacy handoff migration; retain custom rows and historic paths.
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
reports the correct next action without losing the open question.
Record the migration commits and validation outcomes. Do not claim
verification if commands are unavailable or failed.

## 6. Rollback

Stop before further PM edits if validation fails. For unapplied work,
leave files untouched. For uncommitted migration-only changes, inspect
the diff and restore only the explicitly approved migration paths from
the recorded baseline; preserve unrelated changes and new files.
Ask before removing newly created files. Never run a broad reset, clean,
stash, or force-push. For committed migration, review and revert the
specific commits in reverse dependency order using the configured Git
workflow, then regenerate derived exports and restore a compatible skill
and docs-site version. Never revert unrelated or subsequent user changes.
If later edits depend on the migration, plan a forward repair instead.

Report the rollback/repair result, preserved source paths, any unresolved
conflicts and one next action.
