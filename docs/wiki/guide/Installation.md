# Installation

Version 36 installs 16 PM capabilities. Earlier pm-* command names are
operation aliases, not additional install targets. Existing planning files
and persisted checkpoints retain their contents; pm-setup coordinates
the upgrade and reports obsolete installed copies. Use the owning
capability for new requests.

How to install the skills, then set up the planning files in
your repository.

Run this from the root of the target repository:

```bash
npx skills add https://github.com/purview-dev/pm-skills -y
# or
bunx skills add https://github.com/purview-dev/pm-skills -y
```

Skills install at project level by default. Add `-g` for a user-level
install, or `-a claude-code` to target a single agent. See the
[skills CLI](https://github.com/vercel-labs/skills) for all options.
Setup verifies one physical installation against its release manifest. A
partial project installation takes precedence over a global copy, so missing
or damaged project capabilities cannot be hidden by that copy. If separate
project host locations exist, setup reports the ambiguity and checks the
active host's actual location rather than borrowing another host's skills.

## Native workflow

Design, plan, execute and finish skills are included. No additional workflow dependency is required. Custom handoffs remain optional.

If the repository already has a specification, planning state or another
workflow, start with [Migration](Migration.md) rather than initializing
a new PM root.

## First run

Then, in your agent, say what you want in plain language; the agent runs the
skill it needs, asks only for decisions, and commits the planning files
itself. Naming a skill (`pm-setup`, `pm-init`, `pm-resume`) still works, as an
optional shorthand.

1. "Set up the pm-skills rules here" merges the rules into your existing
   `AGENTS.md` or `CLAUDE.md`, between `<!-- pm-skills:start -->` and
   `<!-- pm-skills:end -->` markers. Nothing outside the markers changes. A
   dirty worktree or an item in progress does not block it: setup runs in
   place and leaves the active item exactly as it was.
2. "Create the planning files" writes `planning/VISION.md` by default and
   seeds the roadmap. Setup asks where to store the planning files first;
   choose a different repository-relative directory if needed. `pm-init` then
   offers the configuration defaults together, asking only about selected
   deviations (Handoffs, Limits, Commits, Interaction, Landing).
3. "What should I do next?" shows your own queue and the one next action. The
   agent can explain, diagnose or recommend anything else the same way.
4. "Change pm-skills settings", "reset settings to defaults" or
   `pm-setup configure` sets, updates or resets any of the configuration
   settings, individually or all at once. An upgrade repairs only missing
   or invalid settings; otherwise it leaves `config.md` unchanged.
5. "Upgrade the docs site", "update pm-skills" or "fix the planning tools" are
   maintenance: they run in place, beside an active item. See
   [Proportionate work and independent maintenance](Proportionate-Work.md).

The files `pm-init` creates are listed in [Planning files](../reference/Planning-Files.md).

## Hosts

Every host reads the installed skills; the difference is how it finds them.
Hosts with native skill loading (Claude Code, Codex CLI) list them to the
model. Hosts that load a project skill by name (OpenCode) use the managed
section in `AGENTS.md` as the index, so run setup once before asking for
standalone product discovery in such a host. A model the provider has disabled
for your region is a host setting, not a pm-skills failure.
