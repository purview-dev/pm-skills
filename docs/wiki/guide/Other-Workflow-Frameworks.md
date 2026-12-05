# Using a different workflow framework

How to hand design, planning, and execution to a workflow skill set other than Superpowers.

The `pm-*` skills never name a framework. Every handoff goes through the **Handoffs** table in
`<PM root>/config.md`, which names one skill and one output location per stage. `pm-setup` writes the
Superpowers rows, and it checks that every skill the table names is installed, whatever framework it
belongs to.

| Stage | What the stage must produce | Default output location |
| --- | --- | --- |
| `design` | A spec, with each architecture decision recorded by `pm-adr` and its `ADR-NNN` IDs named in the spec | `docs/superpowers/specs/` |
| `plan` | A plan file with one `### Task N` heading per task, `- [ ]` steps, and the ADR and `EP-NNN` IDs the tasks constrain | `docs/superpowers/plans/` |
| `execute` | The plan worked, each step ticked as it lands (`pm-export` counts them) | The plan file's checkboxes |
| `finish` | The branch opened, merged, or closed, after `pm-checkpoint` (`done`) wrote the completion record | The branch or pull request |

Use those four stage names exactly: `pm-next` and `pm-checkpoint` look a stage up in the table, and an
item resumes through it. Keep each output location where that framework really writes, because
`pm-export` reads the plan's checkboxes from the path `NOW.md` records.

## What a stage is handed

Two handoffs have a fixed shape, so a replacement framework has to accept them:

- **Every design handoff** lists the accepted and proposed ADRs, or says there are none, and asks
  design to read the ones its decision touches and to name the ADR IDs in the spec.
- **Every plan handoff** lists the ADRs and `EP-NNN` principles the spec names, each principle with
  its check, and asks the plan to cite them in the tasks they constrain.

`pm-next`, `pm-checkpoint`, `pm-resume`, `pm-rejoin`, and `pm-revise` cite both when they enter or
re-enter design or plan, so a framework that ignores them weakens the guarantee rather than breaking
the loop.

## Changing the table

Replace a row's skill and output location with your framework's, and keep the stage names. Then run
`pm-setup`: it reports every skill the table names that is not installed, so a missing piece shows up
before the first handoff rather than during one.
