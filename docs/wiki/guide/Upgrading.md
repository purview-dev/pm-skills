# Upgrading

How to update the installed skills and the rules they share, and how the skills
remind you when the two are out of step.

```bash
npx skills update
```

Then tell your agent: "update pm-skills". It runs `pm-setup` itself, replaces
only the section between the markers (which now carry no version), records the
new `Rules version` in `config.md`, and checks the installation as a whole. An
older marker that still carries `version=N` is migrated on that run. When a
setting or Handoffs row is missing or invalid (for example a new setting), it
asks the full configuration interview, offering current values and defaults;
otherwise your configuration stays unchanged. Say "configure pm-skills",
"change pm-skills settings" or "reset settings to defaults" to run the
interview or reset on demand.

An update is maintenance: it needs no clean worktree, no `main` checkout, no
idle `NOW.md` and no finished item, and it never closes the item you are
working on. An update of the framework does not have to wait for a product
item, and a product item does not have to wait for an update. See
[Proportionate work and independent maintenance](Proportionate-Work.md).

`pm-setup assess` is always available as a read-only inventory first; a dirty
worktree or an owned active item is not a blocker, and overlapping edits inside
the managed markers are stale managed content rather than your work. See
[Migration](Migration.md) for existing workflows, schema changes and rollback.

You do not have to remember the order. The next `pm-resume`, `pm-rejoin`, or
`pm-next` compares the rules version with the installed skills version and asks
before work resumes; `pm-help` reports the same finding. Answering yes is a
decision, not a command: the agent does the upgrade.

An update is maintenance: it runs on the branch you are on, with an active item
or uncommitted work, and checks the installation as a whole — rules, PM file
formats, the export schema and the docs-site package. A docs site the update
invalidates is moved to a compatible release in the same operation, or named as
an explicit blocker. See
[Proportionate work and independent maintenance](Proportionate-Work.md).

<!-- purview:likec4 file="../diagrams/pm-skills.c4" view="upgradeCheck" title="The upgrade check" description="Before work resumes, the rules and the skills are compared" height="600" -->
```mermaid
sequenceDiagram
  actor U as You
  participant CLI as skills CLI
  participant REF as pm-setup reference
  participant R as pm-resume
  participant CF as config.md
  participant AF as AGENTS.md or CLAUDE.md
  participant ST as pm-setup
  participant DOCS as Docs site
  U->>CLI: npx skills update
  CLI->>REF: installs the v18 skills
  U->>R: start a session
  R->>CF: Rules version: 17
  R->>REF: skills version: 18
  R->>AF: start marker present
  R->>U: Rules are v17, the skills are v18. Upgrade before continuing?
  U->>R: update pm-skills
  R->>ST: runs pm-setup
  ST->>AF: replaces the managed section between the markers
  ST->>CF: Rules version: 18, plus any new setting
  ST->>DOCS: moves a docs site the new export invalidates to a compatible release
  R->>U: continues with the next action
```

[LikeC4 model](../diagrams/pm-skills.c4)
<!-- /purview:likec4 -->

The versions in the diagram are an example. On purview.dev, select a step to read what happens when
the versions are equal, the section is missing, or the skills are older than the rules.

What each version changed: [Version history](../reference/Version-History.md).
