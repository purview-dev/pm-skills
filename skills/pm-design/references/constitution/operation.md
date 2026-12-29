# Engineering constitution and profiles

**Outcome:** Project-specific enforceable engineering principles and technology practices with existing decisions preserved; actual checks or explicitly manual review.

Read `<pm-setup skill>/references/delivery.md`, AGENTS.md, ENGINEERING.md, ADRs, packages/build/tests/CI and contracts. Constitution belongs in existing AGENTS.md, principles in ENGINEERING.md via engineering operation; no parallel rulebook.

1. Identify surfaces (backend, frontend, CLI, data, distributed, mobile/desktop, infrastructure) and risk. Establish concise testable dependency direction, naming, contracts, errors, cancellation/timeouts, concurrency, config/secrets, observability, performance, security/privacy, reproducibility and dependency lifecycle rules.
2. Read [Profiles](profiles.md) for applicable practices, not mandatory libraries. Map material rule to actual command, test or manual review with rationale. Record ADRs for tradeoffs and exceptions with review condition.
3. Preserve approved instructions; obey existing editing authority. Demonstrate native checks on representative code; identify gaps as actionable fixes. A profile isn't conformance; no silent installation or stack selection.
4. Link existing constitution/engineering file in adopted index. Reuse checks in plan, CI and verification rather than copying policy. Report updated rules, observed outputs, unresolved exceptions.
