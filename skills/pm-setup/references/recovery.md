# Recovery and continuation

This is a mandatory controller policy for every authorised operation, including
native delivery, discovery, direct fixes, PM state writes, upgrades, external
handoffs and bounded batches. Read it on a blocker, not on every successful
step. Recovery is a substep of the owning operation, never another user-invoked
workflow. It grants no new permissions, does not interrupt a foreign session,
and does not convert read-only requests into writes.

## Recovery loop

1. Identify the operation, exact failed step, evidence and owner. Check the
   current scope, interaction mode, repository/host policies, worktree and
   revision. If the user paused or stopped, persist and stop.
2. Classify the observed cause using the registry below. Discover available
   tools and approved alternative routes before concluding a capability
   is unavailable. Inspect actual changes and ownership; never infer that
   a dirty worktree is all yours. Unknown causes require diagnosis, not
   speculative corrective writes.
3. Evaluate the original boundary using `scripts/gate.ts` with observed
   `recovery` facts: code, safe, scoped, capable, authorised, approved
   (explicit permission for this recovery), attempts and limit.
   `recover` means run the named remediation, not that the blocker is cleared.
   Manual offers the scoped action and waits unless already specifically
   approved; hybrid and autonomous proceed only within authority. An ask
   requests the missing decision/permission, not a skill invocation.
4. Before a mutation, record the recovery position in existing lifecycle
   state (NOW.md checkpoint, PAUSE.md when paused, DISCOVERY.md during
   specification, or RUN.md for the owning batch at a safe boundary).
   Use the owning writer and its allowed paths. For an untracked operation
   use the host task checkpoint if available; do not initialise a PM root.
   Preserve the original operation, branch/revision, scope, failed step,
   blocker code, evidence, action and attempts so compaction cannot reset
   the budget. In the existing checkpoint Context or equivalent journal,
   record one line `Recovery: <operation/step> | <branch/revision> |
   <code> | <attempts>/<limit> | <evidence> | <next action>`; keep earlier
   failed attempts and count them even if the blocker code changes.
   On resume inspect postconditions before another attempt. Never write
   for a read-only request or foreign claim, or recurse on persistence
   failure. If persistence is unavailable, stop before non-idempotent
   mutations whose outcome cannot be reconciled after interruption.
5. Perform the smallest authorised action through the existing skill,
   command, or equivalent approved tool. Observe its outcome. Verify the
   failed check and all affected invariants on the resulting revision.
   If cleared, re-evaluate the original gate with fresh facts and continue
   from the failed step; do not restart from the beginning or ask the user
   to invoke it. If still blocked, record the attempt and evidence, diagnose
   again, and retry only on a materially different repair or transient cause.
6. Use the configured narrower retry cap (including Landing Fix attempts
   and timeout), otherwise at most two attempts across the failed step,
   including reclassification and resume. No parallel retries. Before
   repeating any non-idempotent action, reconcile observed postconditions
   (commit, remote PR, migration, export, item/receipt) to avoid duplicates.
   On exhaustion, unavailable capability, unsafe/foreign changes, or
   missing authority, preserve the exact next action and report the concrete
   blocker. Never simulate success or advance the batch.

## Registry

| Code | Scoped remediation |
| --- | --- |
| dirty-worktree | Read-only inspection of index, worktree, ownership and scope; classify as owned or unrelated before any mutation |
| owned-dirty | Inspect exact owned paths, verify, commit per policy, retry; reverify revision-bound evidence as needed |
| unrelated-dirty | Preserve files and index; use an existing safe scoped operation or approved isolated worktree |
| migration-overlap | Follow migration.md; reassess exact write targets and reconcile only owned overlap |
| missing-receipt | Run verification and completion; do not fabricate evidence |
| stale-receipt | Reopen with pm-revise fix-in-place where closed, reverify, then complete |
| stale-export | Refresh through pm-export and validate; preserve prior export on failure |
| format-failed | Format owned paths, recheck and preserve unrelated changes |
| build-failed | Investigate root cause via pm-debug, correct and rebuild affected projects |
| test-failed | Diagnose, repair in scope and rerun targeted and applicable regression checks |
| review-failed | Resolve substantive feedback, then repeat review and verification |
| checks-failed | Retrieve CI logs, repair in scope, reverify, and retry same PR within publish authority |
| outdated-rules | Assess upgrade at safe boundary; apply approved migration then resume |
| missing-dependency | Restore the known required dependency within authorised tool and install policy |
| missing-tool | Discover an approved equivalent or arrange the missing capability under policy |
| interrupted | Reconcile current state and resume checkpoint; do not replay completed effects |
| unmerged-completion | Resume the owning finish step; `Landing` `Merge: auto` already authorises it, `Merge: manual` needs explicit authorisation; do not claim another item early |
| transient | Reconcile side effects, then retry a demonstrably transient idempotent operation |
| decision-required | Ask one focused decision question |
| permission-required | Offer exact action and request only missing authority |
| foreign-owner | Read-only; coordinate with owner, no implicit claim transfer |
| unsafe | Preserve evidence, stop |
| policy-denied | Stop; never bypass a policy or verification guard |
| unknown | Gather evidence, stop writes until classified |

## Commit and verification safeguards

Commit policy is separate from interaction mode. Never stage all paths to clear
a blocker, commit unverified code, adopt unrelated staged changes, bypass hooks,
or reset/stash someone else's work. A PM writer cannot commit source: the owning
delivery step does so; PM commits remain within their existing policy. If policy
is never, an explicit policy change or approval through the proper workflow is
needed, not an override. If a commit includes source changes after verification,
repeat verification and completion as required; old receipts are not reusable.
If an unrelated change prevents a move and no safe scoped route exists, offer
the exact verified commit only if owned and allowed; otherwise protect the work
and request a decision. No new PM schema or docs-site view is needed: the
existing checkpoint carries recovery evidence.

Status-only, assess, review-only and quick-capture routes keep their existing
write limits. Recovery never silently changes product decisions, baseline
approvals, branch/merge policy, acceptance criteria or security settings.
