# pm-verify: default procedure

Read only when selected by the capability router. Relative reference paths resolve from the capability directory.

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Follow `<pm-setup skill>/references/assurance.md`.

Read the PM rules, owning NOW.md, approved spec, plan, product requirements
and relevant engineering rules. Verify the actual item branch and diff
against its PM base. Never declare a check passed without observed evidence.

For indexed items apply `<pm-setup skill>/references/delivery.md` and run the delivery gate for the current item. Resolve stale reviews before receipt; use experience or systems procedures where applicable.

1. Select depth based on change risk: quick (targeted checks and diff),
   standard (all applicable acceptance, regression, architecture, security,
   accessibility and operational checks), or high assurance (independent
   review, negative cases, invariants, threat/failure analysis and
   human acceptance when required). Do not impose irrelevant tests.
2. Read the linked PS requirements and AC criteria. Run real commands
   or inspect actual behaviour; record command, outcome, environment,
   commit/diff, artefact and limitations. Verification can use unit,
   property, contract, integration, architecture, end-to-end, security,
   or manual tests. Verify invariants across meaningful input ranges
   when appropriate; include boundary and invalid examples.
3. Invoke pm-code-review for the bounded review of scope, correctness, quality of tests, unintended changes,
   permissions/data boundaries, migration/rollback and maintainability.
   When authorised and supported, use an independent reviewer with
   bounded context and no write access; otherwise perform a separate
   review pass and say it was not independent.
4. Classify findings as blocker, major, minor or observation. Blockers,
   failed mandatory checks, missing required evidence and material
   requirement drift prevent completion. Route fixes to pm-execute,
   root-cause investigation to pm-debug, and scope changes to pm-revise.
   Apply shared recovery.md to authorised repairs and rerun verification;
   park explicitly deferred minor findings.
5. For a linked product item, append evidence records for the applicable
   criteria in the main worktree's specification/EVIDENCE.md using PM
   session ownership and commit rules. Use the precise current requirement
   fingerprint from the product tool; no guessed hashes. The evidence
   points to a committed implementation revision and commands or artefacts;
   never use release status before actual release. If subsequent code
   changes invalidate evidence, run verification again.
6. If manual acceptance is mandatory, invoke pm-accept and persist the actual
   acceptance evidence; do not interpret silence as assent. Then run
   `bun <pm-specify skill>/scripts/product.ts gate R-NNN --root <main worktree> --delivery-root <item worktree> --revision <item commit SHA>`
   and resolve errors before handing off to pm-checkpoint done.
   Return to the caller with findings and checks, never merge yourself.
7. For rules 26+, prepare the verification receipt for checkpoint completion
   using pm-verify references/receipt.md. Include observed checks, review and
   acceptance; for rules 30+, map every committed Done when bullet to a
   required passing check. Do not stamp a receipt for unverified source.

## Output

Scope, verification mode, revision, tests and outcomes, review findings,
criteria evidence, unverified checks, and next action.
