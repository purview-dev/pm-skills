# pm-docs-site demo

A site built with `@purview-dev/pm-docs-site` from an invented plan, so every view has content: the board, the roadmap and its timeline, milestones, features, the dependency graph, Now, the inbox, briefs, strategy, risks, decisions, the log, the architecture view, and repository docs. The decisions cover every ADR status, a supersede pair, an imported ADR with an empty section, a Mermaid diagram, a code block, and a relative image beside its ADR.

The plan belongs to Slotwise, a booking app for small studios that does not exist. Nothing in it is pm-skills' own plan.

- `planning/` is a PM root written in the pm-skills file format. `planning/planning.json` is generated from it by pm-export: never edit it by hand.
- `docs/` holds the repository docs the site shows, and the spec and plan of the active item.
- The site uses the local `packages/pm-docs-site` through a `file:` dependency, the same way a consumer uses the published package.

From the repository root:

```sh
just demo         # build the package and the demo, then serve it at http://localhost:4321
just demo-check   # check the export, lint the PM files, build, and fail on any empty view
```

After editing `planning/`, regenerate the export:

```sh
bun skills/pm-docs/references/pm-export/scripts/export.ts write --frozen --root examples/demo --pm-root planning/
```

## Product and systems delivery example

The optional delivery.json maps PS-001 to synthetic research, journey, design
system, generated tokens, architecture, OpenAPI contract, engineering, security,
operations, outcome plan and an interactive local prototype. The delivery
knowledge pages show the actual index state; no real customer research,
production reservations, emails, deployments or measured outcomes are claimed.
The prototype demonstrates keyboard join/leave and simulated failure/retry.
Regenerate its CSS and overview when their canonical inputs change:

```sh
bun scripts/demo-token-css.ts > examples/demo/public/delivery-prototype/tokens.css
bun skills/pm-setup/scripts/delivery.ts report --root examples/demo > examples/demo/docs/delivery/index.md
```
