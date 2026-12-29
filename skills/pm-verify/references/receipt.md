# Revision-bound completion receipt

Rules 26+ require one committed receipt per tracked item, including
historical items closed under these rules. Legacy closed branches under
older recorded rules retain their existing path; when migrating a branch
to rules 26, reopen and verify rather than fabricate a receipt.

After observed verification, review and any manual acceptance, prepare
the following Markdown in the item worktree for checkpoint done.
Replace every example value with observed evidence. Never record secrets.

````markdown
# Verification receipt

```json
{
  "item": "R-001",
  "revision": "<full verified implementation commit SHA>",
  "profile": "standard",
  "checks": [
    {
      "name": "<exact Done when bullet>",
      "command": "<actual command or manual observation>",
      "outcome": "passed",
      "required": true,
      "evidence": "<actual result or artefact>"
    }
  ],
  "review": {"mode": "self", "findings": []},
  "requirements": [],
  "acceptance": "not-required"
}
```
````

Rules 30+ require the verified revision to carry the item's committed
active NOW.md, with a required passing check whose name is each exact
`Done when` bullet (line wrapping is normalised). Reuse the same observed
test result for multiple criteria it genuinely proves; do not run a test
again merely to repeat evidence. Additional checks retain descriptive names.
Commit an updated checkpoint before verification when criteria change;
never weaken a criterion to match a test. Rules 26–29 receipts retain their
previous validation while on those rules; upgrading an unfinished item to
30 requires current evidence against its committed checkpoint.

Use one entry per relevant check, including required checks not run. Populate
requirements with the exact ID and fingerprint for every linked requirement
and transitive prerequisite returned by product.ts context R-NNN in the
owning PM root. Use [] only for genuinely unlinked items. The branch
completion record must produce that same context.
An unresolved failed or required unrun check blocks. Review findings
have severity blocker, major, minor or observation, status resolved,
deferred or open, and detail. Major and blocking findings must be resolved
and retested. A deferred minor finding needs explicit disposition and the
existing debt capture. Use accepted only for observed user acceptance if
required; otherwise not-required. An independent review must really be
independent; fallback self-review is labelled. Escalate when project
policy requires independence that cannot be obtained.

Checkpoint done writes the receipt to `<PM root>/assurance/R-NNN.md`
as part of the item-branch Completion record, after the ownership and
uncommitted-state guards. Bring only the relevant current criterion
evidence and linked requirement changes into that record from the main
worktree, using the existing PM-base reconciliation rather than replacing
other sessions' state. Check the actual item branch against the receipt
before committing:

```bash
bun <pm-verify skill>/scripts/receipt.ts R-NNN --root . --pm-root planning
```

The gate checks ancestry, the entire committed tree outside the PM root,
dirty source, check/review/acceptance status and current product evidence
against the verified revision. Completion-only PM commits do not invalidate
the source revision. Changed product requirements invalidate their evidence.
If the gate fails, stop the close, preserve the item and report the blocker.
Do not fabricate a pass or edit evidence to match a changed revision.

pm-ship runs the gate before pushing/merging a rules-26 item. It pins
the PR head to the checked local commit. It never enables host auto-merge
in strict mode, since a later push could supersede that head. A failed CI
fix requires reopening and new verification. Host rules, required
checks and manual review remain authoritative; the receipt is not proof
that an agent honestly ran tests, and is not a substitute for required CI.
