# Technology practice profiles

Optional, selected only for actual repository technology. Never install an example without authority.

| Surface | Design and engineering checks |
| --- | --- |
| .NET | Nullable/value constraints, dependency direction, async cancellation, public API/serialization compatibility, test architecture (TUnit if selected), migration/integration; existing Aspire/Purview tooling |
| React/TypeScript/web | Typed contracts, semantics, component state/keyboard, tokens, responsive/visual checks, WCAG AA, bundle/performance and network errors |
| API | OpenAPI validation, client drift, auth/tenant boundaries, idempotency, errors, paging/rate budgets |
| Data | Constraints, migrations/forward repair, reconciliation, backup/restore, privacy/retention, performance |
| CLI | Stable exit codes, stdout/stderr/JSON, help, cancellation, offline and permission failures |
| Distributed/events | Ordering, deduplication, retry/backoff, consistency, replay, dead letters, traces/failure injection |
| Mobile/desktop | Accessibility, offline/degraded behavior, input modalities, permissions, lifecycle/upgrade, device matrix |
| Infrastructure | Declarative plans, policy, least privilege, environment parity, secrets, rollback/restore, drift |

Select measurable fitness functions and tests matching risk. Test behavior, not presence of favored tools.
