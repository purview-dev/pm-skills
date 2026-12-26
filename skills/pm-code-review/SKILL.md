---
name: pm-code-review
description: Use to request, perform, or respond to implementation review at a task, branch or pull-request boundary, or before verification.
---

# pm-code-review

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Modes: **review**, **request**, **respond**. This is engineering review, not
pm-review (roadmap triage). Read risk profile and scope. Direct work needs
no PM setup; active delivery remains on its owning branch.

## Review or request

1. Identify exact base, head, approved scope, spec/plan, acceptance checks,
   engineering principles and risk. Inspect the diff and tests. Include
   changed files, commands/results, unresolved questions and the targeted
   failure modes in a bounded review packet. Do not send secrets.
2. Choose self-review or, when authorised and available, an independent
   read-only reviewer through pm-delegate. Record which was actually used.
   Independent reviewers inspect the source, not only the implementer's
   summary. Never fabricate independent approval.
3. Review requirements and non-goals first, then implementation quality,
   maintainability, test adequacy, regressions, permissions, privacy,
   security, migration/rollback and user experience where applicable.
   Include a distinct acceptance compliance finding for missing scope.
4. Return evidence-located findings: ID, severity (blocker, major, minor,
   observation), path/line or criterion, expected versus observed,
   consequence and proposed resolution. Record no findings only after
   inspection. A blocking or major finding stops completion.

## Respond to feedback

Read the entire comment and its relevant thread before deciding.
Compare the claim with actual code, tests, scope and current revision.
Do not blindly implement suggestions or dismiss them. Respond with
evidence and a disposition: accepted/fixed, clarification needed,
rejected with rationale, or explicitly deferred minor with debt record.
Escalate conflicting reviewer or product decisions to the user.
Use pm-debug for defects and pm-revise for scope changes; re-review
affected code and rerun relevant checks after every fix.
Do not post external replies, resolve threads, or merge unless authorised.

Feed the final findings and review mode to pm-verify. Findings correspond
to the checked revision; a changed revision invalidates affected review.
