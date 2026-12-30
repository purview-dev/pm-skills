# Installed bundle preflight

Before a workflow mutation, and after any install or removal, run
`bun <pm-setup skill>/scripts/install.ts check --root .` in the project.
Require `ready: true`: all 16 owners must match the shipped release manifest in
one selected install scope. A cached host list, lock entry, or SKILL.md alone
is not proof. Status/help report missing or stale bundles without writes. Use
the preflight once per session unless installation changes or a route fails.
Project locations containing any canonical owner, including a broken link,
take precedence over home locations. If distinct locations are present, select
the active host explicitly with `--directory .agents/skills` (or its actual
location); the host's own registration and install path determine which.
Identical linked views count as one location. Do not combine locations or
select a home copy to mask a project installation. Pass the same
`--directory` to `assess.ts` when inventorying the selected host.

If files exist but the host did not register a capability, read the installed
owner SKILL.md and selected operation directly; no new plan or setup loop.
If missing/stale, recover within the authorised operation: run
`bun <pm-setup skill>/scripts/install.ts repair --root .` for the canonical
project installation when the owner directory is absent. This uses exact owner paths at the installed major's
release tag, never prunes, and rechecks the actual installed bytes. If that
tag is unavailable, stop and report the failure; a full upgrade is separate.
When locations are ambiguous, pass the same selected `--directory` to repair;
only the canonical `.agents/skills` project location supports automatic repair.
Never automatically repair a linked owner or linked project skill directory;
inspect its target and provenance first.
Never overwrite an existing stale or incomplete owner automatically: the
installer replaces its directory and could delete user edits. Preserve it,
report the affected owner and review its contents before replacement.
For a missing project `pm-setup`, run repair from a verified copy of the
same release; without one, reinstall the bundle and recheck.
Never remove a current owner (including pm-docs or pm-session),
trust a CLI deleted-upstream guess, or manually advance NOW.md in place of a
missing checkpoint. Do not repair unknown provenance or another scope.
If repair is blocked, keep the active item and exact stage unchanged and report
actual missing files/capabilities; do not repeatedly ask already resolved questions.
