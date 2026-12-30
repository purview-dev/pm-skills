# Repository layout

Where each skill, its references and templates, the docs-site package, the scripts, and this
repository's own planning state and site live.

```text
skills/
  pm-setup/
    SKILL.md
    version.txt                    the skills version the upgrade check reads
    references/AGENTS-section.md   the managed section (skill table, rule index, performance budgets)
    references/rules.md            the shared rules: definitions, order, challenge, persistence
    references/workflow.md, edits.md   non-interruption, persistence, asking; roadmap order and edits
    references/proportionality.md  work classes, maintenance during a workflow, execution intent
    references/upgrade.md, formats.md, git.md, commit.md, branch.md, sync.md, definitions.md   the rest
  pm-init/
    SKILL.md
    templates/
  pm-resume/SKILL.md
  pm-rejoin/SKILL.md
  pm-next/
    SKILL.md
    scripts/sync.ts          PM sync
  pm-up-next/SKILL.md
  pm-park/SKILL.md
  pm-bug/SKILL.md
  pm-risk/SKILL.md
  pm-shape/SKILL.md
  pm-discover/SKILL.md
  pm-strategy/SKILL.md
  pm-purview/
    SKILL.md
    references/catalogue.md
  pm-checkpoint/SKILL.md
  pm-pause/SKILL.md
  pm-revise/SKILL.md
  pm-review/SKILL.md
  pm-item/SKILL.md
  pm-board/SKILL.md
  pm-roadmap/SKILL.md
  pm-status/SKILL.md
  pm-export/
    SKILL.md
    references/format-rules.md  the nine rules every export run follows
    references/planning.schema.json
    references/planning.example.json
    scripts/                 planning.ts, schema.ts, export.ts
    scripts/__fixtures__/repo/  the synthetic repository the exporter tests run on
  pm-docs-site/
    SKILL.md                 the package rules, modes, and guard
    references/plan.md       steps: plan and check
    references/maintain.md   steps: maintain (upgrade, repair, export refresh, reconcile)
    references/build.md      steps: scaffold, extend, upgrade
    references/aspire.md     step: the AppHost resource
    references/outputs.md    the fixed reply for each mode
    references/spec.md       the four-file site on the @purview-dev/pm-docs-site package
    references/template-files.md  the frozen list of files the old templates rendered
    scripts/consumer.ts      writes a package site, or migrates a template site onto it
    templates/aspire/        module: the AppHost resource
  pm-help/
    SKILL.md
    scripts/context.ts       the per-session context report
  pm-lint/
    SKILL.md
    references/rules.md      the PM file format rules
    scripts/                 rules.ts, format.ts, structure.ts, lint.ts
  pm-adr/SKILL.md
  pm-engineering/SKILL.md
  release/SKILL.md           repository-only: picks and commits a version bump
packages/
  pm-docs-site/            the @purview-dev/pm-docs-site npm package
    package.json           its own version, tagged pm-docs-site-v<version>
    lib/                   the TypeScript source Node loads: index.ts (the Astro
                           integration), cli.ts (dev, build, check), types.ts (its
                           options), options, schemaVersion range, docs sources
    dist/                  lib/ built to JavaScript and declarations (gitignored,
                           published; bun run build)
    src/                   the pages and components the integration serves
    scripts/check-exports.ts   refuses a publish whose entry points are missing or the wrong kind of file
    test/                  unit, build, packed-install, and browser tests
    LICENSE.md             a copy of the root licence, checked by validate
docs/wiki/                 this documentation, published on purview.dev
  contributing/            this repository's instructions, indexed from AGENTS.md
  guide/                   user guides: installation, the loop, proportionate work, docs site
docs/specs/ and docs/plans/  new delivery designs and plans (historical paths retained)
evaluations/               behavioural evaluations against real agent hosts
  run.ts                   the runner: fixtures, phases, checks, transcripts
  checks.ts                the assertions (file, git, journal, response) and their tests
  adapters/                opencode.ts, codex.ts, lib.ts: install the skills and drive a host
  cases.json               the single-phase cases; run.ts adds the generated ones
  release-gate.ts          optional evaluation evidence bound to a digest of the inputs
examples/demo/             the demo site's invented plan
planning/                  this repository's own PM state
docs-site/                 this repository's own project site: four files, on
                           file:../packages/pm-docs-site
scripts/                   each with its .test.ts where it has one
  validate.ts              just validate
  agents-top.ts            the AGENTS.md top part limit and index
  rule-files.ts            rule-file citations (ADR-020)
  skill-counts.ts          pm-setup's skill counts
  package-docs.ts          the `latest` dependency the package's docs show
  setup-skills.ts          just setup-skills
  bump-version.ts          just bump
  semver.ts                SemVer helpers
  check-version.ts         just version-check
  check-demo.ts            just demo-check
  workflows.test.ts        pins the publish workflow's release rules
.github/
  copilot-instructions.md
  workflows/
    ci.yml
    release.yml
    publish-pm-docs-site.yml  publishes @purview-dev/pm-docs-site to npm
package.json
LICENSE.md
```
