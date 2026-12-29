# Project knowledge portal

**Outcome:** Actual readable delivery overview or validated portal update linked to canonical artifacts, not a second book.

Read `<pm-setup skill>/references/delivery.md`. Use existing portal/site if installed; `bun <pm-setup skill>/scripts/delivery.ts status --root .` reads index. Generate overview with report (stdout, write to approved docs path only if requested, e.g. docs/delivery/index.md). Verify scope, linked artifacts, review status, metrics and findings. Use existing Markdown sources, architecture/product views; expose journeys, design-system docs, architecture/contracts and runbooks through existing source paths. Never embed secrets, sensitive research or duplicate normative text. Validate index via check and inspect rendered links/build where tooling available. Generated page is not independently verified product outcome; report stale/unreviewed/missing data.
