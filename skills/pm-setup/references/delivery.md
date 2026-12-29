# Product and systems delivery

Read for material product, experience, architectural or operational change, not a routine direct fix. Use existing authority, ownership, proportionality, specification and completion policy.

## One project knowledge model

- AGENTS.md owns constitution and repository constraints. ENGINEERING.md owns enforceable engineering principles; ADRs own technical decisions.
- The product book owns normative requirements, actors, business rules, acceptance, scope and exclusions. Research supplies evidence; designs/contracts specify how to deliver agreed intent, never silently replace it.
- Existing project locations and native formats win. Journeys, tokens, architecture-as-code, schema contracts, runbooks and research can live anywhere in the repository. Do not create a parallel book, copy requirements across designs or duplicate receipts.
- `delivery.json` at repository root is an optional reference index, not a second source of requirement text or a new workflow. Adopt it for material multi-discipline delivery when authorised. No automatic creation for legacy projects, direct fixes or disposable experiments.

## Select depth and applicable domains

Inspect prior decisions, current design system and constraints before asking. Agree scope and select only applicable domains. Material customer journeys need experience design; reusable visual components need design-system review; system boundaries or interfaces need architecture/contract review; material privacy, permissions or data risk needs security review; deployment/reliability changes need operational review. Product decisions need research and measurable outcomes. Engineering principles apply to all code.

At design, cite relevant artifacts and PS/AC. If uncertain, create the smallest reversible experiment, compare distinct alternatives including reuse/no change, and record evidence. Never invent personas as real customers, interviews, approvals, measurements or successful tool results. Mark hypotheses, synthetic data and unobserved outcomes. For a direct fix use existing standards and targeted checks without adding files.

## Index contract

Read delivery.example.json, delivery.schema.json and (for measurements) outcome.schema.json only when adopting. Use stable unique DA-NNN artifact IDs, repository-relative normalised paths, kind, linked agreed PS IDs and dependency artifact IDs. Shared constraints can link no requirement; item-specific work links its agreed requirements. Reuse IDs/paths; never duplicate normative text. For each tracked item once adopted record selected domains, rationale and applicable artifacts; an empty domain list requires a specific direct-work rationale. Domains: product, experience, design-system, architecture, contracts, engineering, security, operations. Declared domains cannot be silently dropped to get a green gate.

Run `bun <pm-setup skill>/scripts/delivery.ts status --root .` for content/requirement/dependency fingerprints, review state and outcome metrics. Review affected artifacts against actual inputs and record the fingerprint and source of that review; a fingerprint alone is not evidence or human approval. Unchanged reviews stay current across Git checkout line endings for known UTF-8 text formats; binaries are hashed byte-for-byte. The script reports missing/stale artifacts and broken links without editing or executing contents. Product PS/AC gate and receipts still apply. `check` validates structure, `gate R-NNN` checks selected design scope and reviews, `impact PS-NNN` or `impact DA-NNN` traces dependents, `report` renders Markdown overview. Absence of index means not adopted, not verified.

Token checks cover DTCG token/group structure, types and aliases, not full value/schema conformance; use native validator. Outcome artifacts contain metric, baseline (null if unknown), direction, target, unit and source, optional actual observation with value, date, release and source. Helper computes met/missed/planned; a plan never counts as observed. User research and external facts require genuine provenance.

## Handoff and gates

- Before changing requirements run ordinary product impact and delivery impact if indexed. Inspect affected journeys, contracts, models, tests, released behavior and operations; propose scope changes, not unrelated automatic edits.
- Design declares applicable domains, actual files and current fingerprints, unresolved choices. Plan maps PS/AC and artifact IDs to outputs and checks. Execute within approved bounds; revise invalidated designs.
- Verify runs project-native checks and records revision-bound evidence in existing receipt/ledger; indexed items run delivery gate in addition to product gate. For linked worktrees use product.ts gate with canonical PM --root and actual item --delivery-root, so evidence is against the correct requirement and artifact locations. No missing/stale reviews at closure. Gate cannot prove semantic quality, full conformance or truth of self-reported evidence.
- Landing, deploy, availability, adoption and outcomes are distinct. Never infer release from merge or success from usage. Release readiness and outcome review require appropriate authority for deployment and telemetry.
- Use existing docs-site Markdown sources and product/architecture views for the knowledge portal; generate delivery overview only on request, not a second book.

## Reference baselines

Apply standards as appropriate: GOV.UK Service Standard (users, whole service, outcomes), WCAG 2.2 AA for web by default, DTCG token exchange, C4/LikeC4, OpenAPI/AsyncAPI/JSON Schema, NIST SSDF. Verify adopted version/tool; checklist is not certification.
