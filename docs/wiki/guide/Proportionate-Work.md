# Proportionate work and independent maintenance

How much process a change gets, how maintenance runs beside an active item,
and what to say to the agent. You never name a skill, a class or a command.

## Say what you want

| You say | The agent does |
| --- | --- |
| "Update pm-skills" / "upgrade everything" / "fix the planning tools" | Works out whether it is an install, update, migration, repair or verify; does what is needed and checks the whole installation |
| "Upgrade the docs site" / "fix the broken docs site" | Updates `@purview-dev/pm-docs-site` and its lockfile, refreshes a stale export, rebuilds and validates |
| "Do this now" / "fix it" / "implement this" | Does the work and reports the result; it does not file it for later |
| "Add it to the roadmap" / "park this" | Writes the record and does not start the work |
| "Walking me through the design first" | Stops at each step you asked for |

Naming a skill (`pm-setup`, `pm-docs-site`, `pm-resume`) still works as an
optional shorthand. It is never required.

## Work classes and the process each gets

The agent infers the class from your request and the repository. Nothing is
stored, labelled or configured.

| Class | Examples | Process |
| --- | --- | --- |
| Exploratory | prototype, spike | lightweight, no PM state |
| Product development | a feature, a capability | proportionate specification, then the lifecycle |
| Architecture | a structural or technology decision | design, an ADR, validation |
| Defect | bug, regression | investigate, correct, regression test |
| Maintenance | dependency or tool upgrade, configuration, generated artefacts, tooling repair | direct execution, validated |
| Framework maintenance | pm-skills update, migration, export schema or docs-site compatibility | independent of product work |
| Documentation | a correction or improvement | direct execution |
| Operational | CI, deployment, infrastructure | risk-based validation |
| Emergency | critical defect, security vulnerability | expedited, safety gates kept |

Process follows risk, reversibility, impact, dependencies and your own
preferences — not size. A dependency bump is not a delivery: it needs no roadmap
item, requirement, milestone, design, plan or feature branch unless the risk
genuinely calls for one.

## Maintenance during an active item

An active item is context to preserve, not a veto. "Upgrade the docs site, I am
in the middle of R-030" runs the upgrade on the branch you are on: it keeps to
the files the upgrade writes, leaves `NOW.md`, the plan, the checkpoint and your
staged, unstaged and untracked work exactly as they were, validates the result,
and reports what changed. It does not ask you to finish the item first, and it
does not create a roadmap item for the maintenance.

When a roadmap item already covers that maintenance (for example `R-044 Docs
site: upgrade to the pm-docs-site package`), the agent completes and reconciles
that item instead of duplicating it, and still leaves the active item alone.

Only a genuine conflict stops it: the same lines you have uncommitted, a safety
or permission gate, or a technical dependency. Then it names the conflict and the
smallest thing that would unblock it.

## Updating pm-skills during active development

Updating the framework is maintenance too. It works on a feature branch, with an
active item, a paused workflow, staged and unstaged changes, untracked files,
and a partially applied earlier update. The update is one installation:
installed skills, the managed section, `Rules version`, PM file formats, the
export schema, the docs-site package, `.gitattributes` and the merge driver are
checked together, and a component the update invalidates is brought along or
named as an explicit blocker.

Running it twice changes nothing the second time.

## Interaction preferences

Three first-class modes, switched whenever you like — by asking, or by saying
"walk me through it", "stop after each step", "go ahead and handle it" or
"implement all these approved items without asking":

- **Human-led**: one meaningful decision at a time; the agent still does the
  technical work.
- **Hybrid** (default): runs what is understood and authorised, asks on material
  uncertainty and real approvals.
- **Autonomous**: completes the authorised objective, including research,
  design, plan, implementation, tests, review and recovery, and stops only on a
  genuine blocker, a missing authority or completion.

## Recovering

A failed step is diagnosed and repaired within the authority you gave:
a failed install changes nothing and reports the command's first line; a failed
build is read once and fixed when the fix is in scope; an interrupted update
resumes from what it recorded. Recovery restores only the paths the operation
wrote — never a broad reset, a stash or a force push over your work.
