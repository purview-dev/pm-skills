# Operational and service readiness design

**Outcome:** An actionable operational design and runbook with measurable reliability, recovery and outcome conditions, aligned with actual system architecture.

Read `<pm-setup skill>/references/delivery.md`, architecture, deployment config, existing SLOs/runbooks, risks and product goals. No infrastructure changes or production access without scope.

Establish service owners and dependencies, workload/availability and latency budgets, telemetry (logs/metrics/traces without sensitive content), health/alerts, incident triggers, triage, escalation, recovery, data restore/reconciliation, capacity and cost limits. Define rollout/feature flags, migration and rollback/forward repair, compatibility, config/secret handling, observability at release and support/customer handoff. Include actionable commands only when verified/rehearsed in a safe environment; document prerequisites, safe stop conditions and actual results; untested runbooks stay unverified. Link PS/AC and design/contract/ADR/risk artifacts. Define product/customer metric baseline, target and collection source; release readiness and outcome review are separate operations. Save runbook in existing project location, link operations artifact when indexed. Verify actual paths and relevant agreed checks; no deploy permission.
