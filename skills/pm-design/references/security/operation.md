# Security and privacy by design

**Outcome:** Scoped threat/risk model and control design linked to requirements, with actual security acceptance checks and explicit residual risks.

Read `<pm-setup skill>/references/delivery.md`, existing risk register, requirements, ADRs, permissions and system/data flows. Treat policy, privacy and tenancy constraints as non-negotiable. No attack testing outside an authorised isolated fixture.

Identify assets and actors, data classification and lifecycle, trust boundaries, entry points, permissions and abuse cases. Threat-model unauthorized data access, tenant leakage, tampering, service abuse, credential misuse, dependency and supply-chain risks. Define prevention, detection, response and verification (least privilege, secret management, auditing, retention/deletion, safe failure, dependency provenance) with owners and residual risk. Prioritise mitigations according to actual impact and uncertainty; use pm-risk for accepted material risk, ADR for technical choices. Map PS/AC to positive and negative security tests; use NIST SSDF as contextual baseline, not evidence of certification. Save actual threat/control model at agreed project path; for indexed work use security artifact and link architecture/contracts. Route systems assurance for actual check results; distinguish designed from verified.
