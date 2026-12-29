# Installed bundle preflight

Before a workflow mutation, and after any install or removal, run
`bun <pm-setup skill>/scripts/install.ts check --root .` in the project.
Require `ready: true`: all 16 owners must match the shipped release manifest in
one selected install scope. A cached host list, lock entry, or SKILL.md alone
is not proof. Status/help report missing or stale bundles without writes. Use
the preflight once per session unless installation changes or a route fails.

If files exist but the host did not register a capability, read the installed
owner SKILL.md and selected operation directly; no new plan or setup loop.
If missing/stale, recover within the authorised operation: run
`bun <pm-setup skill>/scripts/install.ts repair --root .` for the canonical
project installation. This uses exact upstream owner paths, never prunes, and
rechecks the actual installed bytes; a newer upstream release requires a full
approved upgrade. Never remove a current owner (including pm-docs or pm-session),
trust a CLI deleted-upstream guess, or manually advance NOW.md in place of a
missing checkpoint. Do not repair unknown provenance or another scope.
If repair is blocked, keep the active item and exact stage unchanged and report
actual missing files/capabilities; do not repeatedly ask already resolved questions.
