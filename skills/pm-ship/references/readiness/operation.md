# Release and operational readiness

**Outcome:** Evidence-backed readiness of actual revision/environment, release conditions and operational handover; deploy only under separate explicit authority.

Read `<pm-setup skill>/references/delivery.md`, verification receipts, architecture/contracts, CI/CD, runbooks and risk decisions. Not landing mode; no push/merge/deploy/PM writes from assessment. Release ID comes from actual host/deployment and revision, not a projected tag.

Check release artifacts, migration/compatibility, flags/rollout/rollback, recovery, security/privacy, configuration, health/alerts/telemetry and SLO/error budget where applicable, capacity/cost, ownership/support and customer communications. Reuse actual CI/deploy results; missing checks block readiness. For material operational change save runbook via authorised pm-design with detection, triggers, resolution, owner, verification and restore. Define observation window and success metrics.

Report readiness vs deployed vs verified-in-operation separately. Record real release evidence only after observed, through existing receipt policy and owner. Readiness does not grant deploy permission. Escalate failed rollout within approved recovery or stop with blocker.
