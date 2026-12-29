# Product and systems delivery

Delivery Skills extends the existing specification and delivery lifecycle without adding discoverable skills. The repository/install URL and pm-* names remain compatible.

| Domain | Intent | Route | Demonstrable output |
| --- | --- | --- | --- |
| Foundation | Constitution, setup and project knowledge | pm-setup; pm-design constitution | Existing project rules and observed applicable checks |
| Discovery/product | User needs, alternatives, evidence, strategy and specification | pm-discover research; pm-specify; pm-shape; pm-strategy | Decision/hypothesis, grounded requirements and acceptance |
| Experience | UX/CX, service journeys, prototypes and design system | pm-design experience; design-system | Journey, usable prototype, tokens/components and state checks where applicable |
| Architecture | Domain/system, data, contracts, threat and operational design | pm-design architecture; contracts; security; operations | Native models, contracts, controls, runbooks and validators |
| Engineering | Slices, implementation, repair and tests | pm-plan; pm-execute | Working, independently verifiable deliverable |
| Assurance | Experience, architecture, contract, security, resilience | pm-verify experience; systems; default | Actual revision-bound evidence with limits |
| Delivery | Landing, release readiness and measured outcome | pm-ship land; readiness; observe | Observed host/release/measurement state, not an assumed success |
| Knowledge | Current project state and artifact overview | pm-docs knowledge; pm-status | Validated index and rendered/inspectable overview |

## Keep the workflow proportionate

Describe the goal naturally; route only applicable operations. Existing project files, contracts, design tools, engineering practices and user choices win. No mandatory design system for a CLI or new artifact for a tiny repair. Use user research evidence, not fabricated personas. Record decisions once. For a mature project opt into a delivery index where multi-disciplinary traceability is valuable.

## Living delivery index

The optional repository-root delivery.json links existing agreed PS requirements to project artifacts using stable DA IDs, dependencies and tracked item scopes. Normative content stays in the actual documents/models/contracts. Review fingerprints cover artifact bytes, linked requirements (including prerequisites) and transitive artifact dependencies. A changed requirement or model makes downstream reviews stale. Review evidence records observed source, never assumed approval. The existing product gate and receipts remain authoritative for implementation acceptance. The new gate covers design readiness, including selected required kinds and stale artifacts; it does not certify a standard or infer truth from a claimed source.

Run the installed shared script (paths shown for this repository):

```sh
bun skills/pm-setup/scripts/delivery.ts status --root .
bun skills/pm-setup/scripts/delivery.ts check --root .
bun skills/pm-setup/scripts/delivery.ts impact PS-001 --root .
bun skills/pm-setup/scripts/delivery.ts gate R-001 --root .
bun skills/pm-setup/scripts/delivery.ts report --root .
```

The example directory includes a synthetic booking slice with journey, tokens/component contract, architecture/API, engineering, security, runbook and outcome plan, plus a runnable keyboard-operable local prototype and its tests. It demonstrates structure, not real customer research or implementation. The demo site uses its existing Markdown source configuration to show the delivery overview alongside product and architecture views.

## Design quality

Use established project formats. Selected guidance: [GOV.UK Service Standard](https://www.gov.uk/service-manual/service-standard), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [Design Tokens Community Group](https://www.designtokens.org/), [C4](https://c4model.com/), [OpenAPI](https://spec.openapis.org/oas/), [NIST SSDF](https://csrc.nist.gov/Projects/ssdf). These inform proportionate checks, not blanket compliance or mandated tooling.

## Outcomes

Released is distinct from merged and verified. Measure actual target/baseline, units, direction, source and observation window against a real release. Where unavailable, report planned or unknown, never adopted or successful. Use evidence to challenge strategy and independently useful follow-up work.
