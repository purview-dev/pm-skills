# Upgrade rules

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

## Shared definitions

- **Rules version:** the installed version of this section, recorded as
  `Rules version` in the `Install` section of `<PM root>/config.md`. It is
  the only version of record, and it survives edits, merges, and rewrites
  of the agent instructions file.
- **Skills version:** the number in `version.txt` in the installed
  `pm-setup` skill folder (locations: `pm-setup` step 2, item 4). The rules
  and the skills ship together, so equal numbers normally mean current rules. An
  explicit pm-setup compares the managed section for same-version drift.
  At normal resume/claim gates use the cheap section check below; do not
  load the full template into model context.
- **Legacy version:** an install made before version 6 carries `version=N`
  in its start marker instead. Treat it as the **Rules version** when
  `config.md` has none; `pm-setup` migrates it and rewrites the marker
  without a version.

## Upgrading before work resumes (mandatory)

The rules and the skills carry the same version, and a new behaviour
usually needs both. The version of the rules installed here is recorded in
PM state (`Rules version` in `<PM root>/config.md`), not in the agent
instructions file, so editing, merging, or rewriting that file cannot lose
it.

`pm-resume`, `pm-rejoin`, and `pm-next` run this check before anything
else. `pm-help` reports it as a diagnosis. `pm-setup` never runs it,
because it is the fix.

1. **Read the state** (this file's Shared definitions): the **Rules version** from
   `<PM root>/config.md`, the **Skills version** from the installed
   `pm-setup`'s `version.txt`, and whether any agent instructions file still
   contains `<!-- pm-skills:start`. In bash,
   `grep -o 'Rules version: [0-9]*' <PM root>/config.md` and
   `cat "<pm-setup skill>/version.txt"`; in PowerShell,
   `Select-String -Path '<PM root>/config.md' -Pattern 'Rules version: \d+'`
   and `Get-Content '<pm-setup skill>/version.txt'`.
   If `<PM root>/config.md` is missing, skip this check: the skill's own
   guard reports the missing state. If `pm-setup` is not installed, the
   skills version is unknown: reply `Skills version unknown: pm-setup is
   not installed.`, recommend
   `npx skills add https://github.com/purview-dev/pm-skills -y`, and stop.
   If `version.txt` is missing, the skills predate it: report `Skills
   version unknown`, recommend `npx skills update`, and continue on the
   recorded rules.
2. **Compare:**

   | Rules version | Start marker in the agent file | Action |
   | --- | --- | --- |
   | equal to the skills version | present | check managed section (below) |
   | older than the skills version | present | step 3 |
   | newer than the skills version | present | step 5 |
   | any, including a legacy marker version | absent | step 4 |
   | not recorded | present | step 4 |

   For equal versions, run `bun <pm-setup skill>/scripts/section.ts --root .`
   from the main worktree. Current means continue; refresh means routine
   scoped pm-setup through step 3, not a version change. Missing/malformed
   means repair through step 4. If Bun is unavailable, compare only the
   managed block against the shipped reference, accounting for the root
   and marker. Status-only reports drift without writing.

3. **Upgrade.** Follow recovery.md: assess a scoped upgrade and apply it
   without interruption if already authorised in hybrid/autonomous mode.
   Otherwise ask one choice question: `Rules are v<old>; the skills are
   v<new>. Upgrade before continuing?` with the options `Refresh rules (recommended)` and `Continue on v<old> for this session`. On approval, perform setup internally, report its outcome, then resume
   the authorised operation. On `Continue`, put `Upgrade debt: rules v<old>, skills v<new>.`
   in the output `Note` and continue.
4. **Repair, record, or migrate.** Assess first and apply a safe repair
   when authorised under recovery.md; otherwise reply `Rules: v<version or not
   recorded>; skills: v<version>; section: <present | missing>.` Then ask:
   `Repair the installed rules?` with the options `Repair rules (recommended)`
   and `Continue`. `pm-setup` records the version, migrates a legacy marker,
   and re-installs a missing section. On `Continue`, put `Upgrade debt:
   rules <version or not recorded>, skills v<new>.` in the output `Note`
   and continue, except when the section is missing: then stop, because the
   rules the user relies on are not in the agent file.
5. **Skills older:** reply `Skills are older than the rules (v<old> against
   v<new>).` and ask: `Update the skills now?` with the options `Update and refresh rules (recommended)` and `Continue on v<old>`. If
   authorised, use the supported skills updater, assess and run setup,
   then resume. If the host requires user action, request just that action.
6. **A start marker without a version is normal.** It marks the boundaries
   only. A marker that still carries `version=N` is a legacy install, and
   `pm-setup` migrates it.
7. **During a workflow**, a requested upgrade can run at a safe boundary
   of the owning session (Non-interruption rule 4; migration.md). Preserve
   the current stage/question and resume after verification. Do not demand
   a clean checkout or finished item. `pm-checkpoint` and `pm-park` never
   run this check: saving the state always comes first.

After an upgrade, `pm-setup` checks `<PM root>/config.md` against
`<pm-setup skill>/references/configuration.md`. When any setting or Handoffs
row is missing or invalid, it runs the full configuration interview, with
current values and defaults offered, and writes the answers; otherwise it
leaves `config.md` unchanged. Run `pm-setup configure` to set, update, or
reset settings at any time, including `reset-all` to restore defaults. If the
user leaves `PM state commit` unset, PM commits ask before each commit.

The notes for versions 11 to 21 are in `references/upgrade-history.md`
beside this file; read them when upgrading from a version older than 22.

Version 22 keeps a branch review's deferred findings and fixes branch
bookkeeping at the edges:

- `pm-checkpoint` (`done`) parks each review's minor, cosmetic, or deferred
  findings with `pm-park` before it writes the Completion record, then
  deletes the executor's scratch workspace. The output `Note` lists every
  capture path, and captures in the item's worktree ride the record's
  commit.
- `pm-next` creates an item branch with `--no-track`, and `pm-next` and
  `pm-checkpoint` (`pop`) unset an item branch's upstream when it points at
  the PM branch, so a pull on an item branch never pulls the PM branch. The
  Pending pull request guard now says the next item branch is cut from the
  PM base.
- `pm-checkpoint` (`done`) applies the Completion record to the item
  branch's current PM state when the branch is ahead of the PM base only by
  its own PM commits, instead of replacing it with the PM base's files, so
  branch-only ADRs, captures, and export refreshes survive the close.
- `pm-export` no longer reports drift for a Pending pull request whose
  `## Done` line is written, and `pm-lint` expands a directory argument
  (including the PM root) to the PM files beneath it instead of printing
  `pm-lint: no PM files given` and exiting 0.

Run `pm-setup` to install the rules and `pm-export` once. No setting is
added.

Version 23 keeps every docs site on the published package and lets the
package answer for itself:

- `@purview-dev/pm-docs-site` gains `pm-docs-site version [site-dir]` and
  `--help`; `check` prints its version, export path, schema, and docs source
  count.
- `pm-docs-site`'s steps move into `plan.md`, `build.md`, `aspire.md`, and
  `outputs.md`, so no file it reads is above the 5,000-token budget; its
  `Minimum package version` is `0.1.0`. Its `check` and `upgrade` ask
  `pm-docs-site version` (falling back to `package.json` on an older package),
  report a pinned dependency, refuse prereleases, and confirm the four files
  after a migrate.
- `Export on commit: targeted` (default) refreshes the export with
  `pm-export write --changed <files>`: only the keys those files feed, nothing
  if unchanged, and it refuses a change beyond them.
- A docs site depends on the package at `latest`, never a version: an install
  takes the newest release, `bun.lock` records what a checkout built, and
  `bun update` moves it. Scaffold and migrate write the tag, and `check` warns
  when a site is pinned.
- `scripts/performance.test.ts` enforces that budget, so `pm-export`'s
  format rules moved into `references/` too.
- `just`'s docs recipes build the package once (`docs-build`) and install with
  `--force` (Bun hardlinks a `file:` dependency).

Run `pm-setup`, then `pm-docs-site check` for an installed site. No setting is
added.

Version 24 adds `pm-ship`, the finish stage that lands an item's branch:

- `pm-ship` (`land`) pushes the item branch, opens its pull request, watches
  its checks, sets GitHub auto-merge or Azure DevOps auto-complete only when
  something required is still pending, merges with the head pinned once
  every check on the head passed, then switches to the PM branch, runs
  **PM sync**, and deletes the item branch (ADR-027). `auto` is reserved for
  agentic mode.
- Non-interruption rule 11 grants it its git and host commands; it never
  writes the PM root, bypasses a policy, rebases, merges locally, or removes
  a worktree. "PM skills never push" names it as the exception.
- Completion rides the branch, step 4 (ADR-028): a failed check is fixed on
  the same pull request and `Done when` re-checked; the record stays.
  `pm-revise` (`fix-in-place`) reopens the item only when `Fix attempts` run
  out or `Done when` fails.
- `config.md` gains an optional `## Landing` (`Host`, `Merge`, `Merge
  method`, `Fix attempts`, `Check timeout`), checked by `config/landing`
  when present. A missing section means the defaults, with `Merge: manual`.
- The version notes for 11 to 21 move to `references/upgrade-history.md`,
  so `upgrade.md` stays within the 5,000-token skill-read budget.

Run `pm-setup`. To use it, set the Handoffs `finish` row to `pm-ship`
(`land`) and sign in to `gh` or `az`; add `## Landing` with `Merge: auto` to
merge as well as open.

## Version 25

Native design, plan and execute replace external default handoffs. pm-setup
proposes a row-level migration, preserving custom handoffs, existing files
and active item references. pm-specify adds an optional product book and
write-through discovery checkpoint; pm-explore supports reversible learning
without requiring PM state. Existing roadmap and export formats are unchanged.

## Version 26

Adds specification analysis, deterministic traceability and evidence gates,
verification, debugging and conversational acceptance. Version 25 product
books still validate; add acceptance and delivery links when evolving them.
Run pm-export write to regenerate schema 7 and upgrade the docs site.
Schema 6 remains readable by the new site. No mandatory subagents or new
external workflow dependency.

In 26.0.0-pre.2, for upgrades and imports, use pm-setup assess before applying changes.
See the separate [migration protocol](migration.md) for source mappings,
review, rollback and read-only inventory.

In 26.0.0-pre.3, new native testing, code review, optional delegation,
worktree and skill-authoring substeps strengthen assurance. Rules 26
require revision-bound receipts before tracked completion and shipping.
Closed older branches retain their old rules until migrated; do not invent
verification. New interviews record a decision journal; older product
books remain valid and can begin the journal with their next real question.
Host auto-merge is not enabled for strict receipt-gated branches.

In 26.0.0-pre.4, integration corrections align session reports, lint-rule
documentation, and the populated demonstration specification with CI.

In 26.0.0-pre.5, setup supports scoped upgrades during owned active work.
Dirty work and paused/suspended checkpoints are preserved; genuine Git,
ownership and overlapping-write conflicts still require resolution.

In 26.0.0-pre.5, natural-language orchestration supports manual, hybrid
and autonomous operation with bounded scope and persisted continuation.
Existing configs default to hybrid; explicit policy gates remain.

In 26.0.0-pre.6, shared blocker recovery applies to all authorised
operations. Recoverable failures are diagnosed, repaired within scope,
verified and resumed using existing checkpoints and interaction mode.
No new mandatory skill, state file or export schema; prior policy and
verification gates remain.

In 26.0.0-pre.7, product discovery can start and resume in a standalone
book without Git or PM initialization, then be promoted in place. Existing
managed books and journal formats remain valid; no migration is required.

In 26.0.0-pre.8, explicit scoped requests and interaction policy override
redundant confirmations. Same-version managed drift is a refresh; preserve
pre-existing edits and perform authorised handoffs and commits directly.

In 26.0.0-pre.9, all public workflow outputs distinguish agent-owned
continuation, human decisions and stopped/status results. Internal
checkpoint commands remain compatible. Same-version setup refreshes the
managed section; no PM format or export schema change.

In 26.0.0-pre.12, process is proportionate to the work: work classes, the
maintenance that needs no roadmap item, milestone, plan or branch, maintenance
during an active item, immediate execution intent and continuing into
validation live in the new proportionality rule file. `pm-docs-site maintain`
upgrades or repairs a site in place beside an active item and reconciles an
existing upgrade item instead of planning one; pm-setup's Lifecycle rules cover
install, update, migration, repair and verify as one installation, with a
coordinated compatibility check across skills, rules, export schema and docs
site, idempotency and transactional recovery. No PM file or export schema
change.

In 26.0.0-pre.13, the same behaviour is reflected in the documentation and
diagrams: the guide and wiki index new pages, `pm-help`'s skill guide and the
README name `pm-docs-site maintain` and pm-setup's update, migration, repair and
verify lifecycle, and the LikeC4 model gains a maintenance view. No rules or
format change.

In 26.0.0-pre.14, the discovery journal check compares against the committed
journal itself, so rewriting an earlier question, answer or applied decision is
refused by the check that runs after every transaction, not only by a caller
that passes a previous snapshot. Journal format, PM files and export schema are
unchanged; a journal that is not committed yet validates as before.

In 26.0.0, `pm-init` and `pm-setup` ask the full configuration
interview for Handoffs, Limits, Commits, Interaction, and Landing. `pm-setup`
adds a `configure` mode and runs the interview when a setting or Handoffs row
is missing or invalid; the user can keep current values, set new ones, or
reset individual settings or all settings (`reset-all`) to defaults.
`references/configuration.md` holds the questions, defaults, and validation,
and `scripts/config.ts` reads and updates scalar settings deterministically.
Releases are stable only: version scripts and workflows refuse prereleases,
and `@purview-dev/pm-docs-site` `0.1.0` is the stable minimum package version.
No PM file or export schema change.

## Version 27

Automatic landing under `## Landing`:

- `Landing` `Merge: auto` is standing authority for the finish stage in
  every interaction mode: `pm-checkpoint` (`done`) invokes `pm-ship`
  (`land`) automatically after the completion commit, within the configured
  host, merge method, `Fix attempts`, and `Check timeout`. `Merge: manual`
  or a missing section keeps the finish gate. No new config key or schema
  change.
- On `merged`, `pm-ship` returns to the PM branch, runs PM sync, and leaves
  the session on the PM branch with no item active. If landing returns
  `pending`, `awaiting-review`, or another blocker, the session stays on
  the item branch and no next item is claimed.
- `pm-next` with an unmerged or pending completion under `Merge: auto`
  resumes finish automatically, waits for the merge and sync, then retries
  its claim. Under `Merge: manual` it lands only on explicit
  authorisation, stops on the PM branch, and does not auto-claim another
  item. No completion is left stranded unpushed.
- `pm-up-next` (the `what's next` command) reports the landing state —
  completion or pending pull request and `Landing Merge` — and includes it
  in its one next step.
- Budget: the completion checkpoint session measured 24,251 estimated
  tokens with these rules, so the installed-session budget rises from
  24,000 to 25,000 to keep the automatic landing rules on its path.

Run `pm-setup`; no configuration change is required. Set `Landing` `Merge:
auto` to land completed items automatically.

## Version 28

Completion requires specific passing observations, not only a Boolean.
Use the existing completion gate and verification receipts; no new PM
state file is required. Discovery detects repeated question wording and
stable decision keys, including across areas. New questions record a
decision key; explicit revisions reference the original question and
reason. Existing journal events need no rewrite.
Configuration adopts a confirmed default bundle or selected deviations;
upgrades repair only missing/invalid settings and preserve every valid
setting. No new configuration key is required.

## Versions 29–31

See `references/upgrade-history.md` for these changes.

## Version 32

The 42 shipped skills become 16 capabilities. The 28 retired names are
operation aliases under their owning capabilities; no historical command
or checkpoint requires rewriting. Native design/plan/execute/finish
handoffs, PM state and export schema are unchanged.

Install the full new inventory. Use the CLI to remove only old names whose
installation provenance is this repository and whose scope is covered
by the approved upgrade. Check project and global installs separately;
never remove an unrelated or unverified skill or modify another project.
Report remaining retired copies as an incomplete consolidation. Resolve
legacy operation aliases to the current owner even when a stale copy is
present. Refresh managed instructions; verify the new inventory and
operation files before updating the recorded version. Existing custom
handoffs and output paths are preserved; resolve historical aliases
without rewriting them. Reinstall repository-local links using its setup
script. Update pre-commit hooks referencing moved script paths only where
the existing hook is proven managed; preserve custom hooks.

## Version 33

Eight multi-operation capability routers load only the selected procedure.
The completion gate requires declared criteria and output paths, with matching passing evidence.
Update installed skills and managed instructions together; no PM state or export schema migration is needed.

## Version 34

Reposition as Delivery Skills: product, experience, architecture, engineering,
assurance and outcomes. The same 16 pm-* capabilities, historical names,
installation source and PM state schema remain compatible. New routed
procedures and optional repository-root delivery.json track current design
and contract artifacts against existing requirements, with scoped review gate,
impact analysis, token checks and outcome measurement. Existing repositories
do not acquire a delivery index or extra artifacts on upgrade. Refresh
managed instructions and install skills together. No export-schema change.
