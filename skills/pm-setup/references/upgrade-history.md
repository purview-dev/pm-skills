# Historical upgrade notes

Older version notes moved out of `upgrade.md` to keep context bounded. Read only the applicable migration.

Version 11 adds the **Stack file** and **Completion rides the branch**.
`pm-init` creates `<PM root>/STACK.md` on a fresh install; on an older
install a missing file is an empty stack, and `pm-checkpoint` creates it on
the first `push`. Version 11 also changes when an item is closed: run
`pm-checkpoint` (`done`) on the item's branch before the finish step opens
its pull request, and never close it on the PM branch after the merge.

Version 12 adds the **Risk register** and `pm-risk`. `pm-init` creates
`<PM root>/RISKS.md` on a fresh install; on an older install a missing file
is an empty register, and `pm-risk` creates it on the first write. Version
12 also moves the export to `schemaVersion` 3, which adds `risks`: run
`pm-export`, and `pm-docs-site upgrade` for an installed docs site.

Version 13 adds the **Context budget** and **Named reference** rules. Each
item is one context: `pm-checkpoint` (`done`) ends its output by telling
the user to start a new session (`/new` or `/clear`) before `pm-next`, and
a stage handoff passes the spec or plan path instead of the conversation
that produced it. Every skill prints an ID with its title (`<ID> <title>`)
wherever its output names one, never a bare ID.

Version 14 adds `Export on commit` to the `Commits` section: a PM commit
refreshes `<PM root>/planning.json` before it commits, so the export never
lags the Markdown. `pm-init` now writes `PM state commit: always` by
default, and `pm-setup` writes any missing `Commits` setting on upgrade.

Version 15 adds the **Feature branches** rules. `pm-next` pulls the latest
PM branch, creates the **Item branch** from the **PM base**, and claims
the item there, so the claim rides the branch like the Completion
record. A session stays on its branch when the user asks, during an
interruption, and while its pull request is pending. Every branch move
pulls first, with `--ff-only`. No setting is added.

Version 16 adds **Quick capture**. During a workflow, `pm-park` and
`pm-risk` capture classify from the words alone, skip the `Related`
search, and hand the write to a non-blocking background task when the
agent has one, so the step in progress does not wait. `pm-review` runs the
skipped `Related` search when it triages the file. No setting is added.

Version 17 shows referenced IDs first. Output that discusses `V` lines,
milestones, bets, or items prints a `## For this discussion` legend before
the text that names them, and every legend lists each member of a range
(`M1 to M4`) and the neighbours of a position (`after R-010`). Version 17
also adds `pm-pause` and the **Pause file**: `pm-pause` writes the
session's position to `<PM root>/PAUSE.md`, and `pm-resume` continues from
it and deletes it. A missing file means no pause. From version 17 the
release major is the rules version, so every skills release is a rules
upgrade. No setting is added.

Version 19 gives `pm-export` a script, `scripts/export.ts`, that builds
`<PM root>/planning.json` from the Markdown the same way on every run,
validates it against the schema without a package, checks it for
staleness, and answers queries (`get`, `find`, `summary`). The export
format stays at `schemaVersion` 3: run `pm-export` once so the export
records the new skills version. Version 19 also adds the docs site's
default views — Milestones and Features with one page per milestone and
item, Now, Inbox, Briefs, and Strategy — and documents its search: run
`pm-docs-site upgrade` for an installed site. Version 19 also adds
`pm-lint` and the **PM file format**: every PM commit fixes the PM files'
layout and checks their schema before it commits, and `pm-lint hook`
prints a pre-commit hook (lefthook, husky, or git) that runs `pm-lint
check --staged`. Run `pm-lint check` once after upgrading; older files may
need `pm-lint fix` and the owning skill. No setting is added.

Version 20 adds the claimed item's `Serves`, `Owner`, `Size`,
`Depends on`, and `Revisits` to `NOW.md`, and `pm-setup` fills them in for
an item that was active before the upgrade. The export moves to
`schemaVersion` 4: run `pm-export`, and `pm-docs-site upgrade` for an
installed site. `@purview-dev/pm-docs-site` reads `schemaVersion` 4 only
from its next release; a site built on the published prerelease keeps
reading a `schemaVersion` 3 export until it upgrades.

Version 21 removes the unused `itemRef` definition from the export schema,
so a consumer's `<PM root>/planning.schema.json` differs from `pm-export`'s
until it re-exports: run `pm-export` once (the export moves to
`schemaVersion` 5 below). `pm-board`'s Now card names `NOW.md`'s `Owner` and
`Size` as the source of its owner and size. Version 21 also carries the
claimed item's `Note`: `pm-next` writes it to `NOW.md` after `Revisits`,
`pm-checkpoint` `push` and `pop` carry it through `STACK.md`, and `switch`
writes it back to `ROADMAP.md`, recovering `Serves` and `Size` from the
claim commit when `NOW.md` lacks them. No setting is added.

Version 21 also adds `pm-adr` and the decisions folder
(`<PM root>/decisions/`, optional): technical decisions are ADRs, the
design stage records them with `pm-adr`, and `pm-adr import <folder>`
brings an existing ADR folder in. No setting is added.

Version 21 also moves the export to `schemaVersion` 5, which adds `adrs`:
every ADR in the decisions folder, whole. Run `pm-export`, and
`pm-docs-site upgrade` for an installed site; `@purview-dev/pm-docs-site`
reads `schemaVersion` 5 from `0.1.0-pre.3`, with a Decisions view.

Version 21 also puts ADRs across the PM skills. `pm-shape` and
`pm-discover` read the accepted ADRs and challenge an idea that
contradicts one; `pm-revise`, `pm-review`, `pm-purview`, and
`pm-checkpoint` (`done`) change ADRs through `pm-adr`; `pm-status` counts
them and `pm-help` reports stale proposed and broken ones; and every
re-entry into design passes the ADR instruction. No setting is added.

Version 21 also adds **PM sync** (`pm-next`'s `scripts/sync.ts`), so a
squash or rebase merge never leaves the PM branch diverged. `pm-next`
moves the PM branch back to its remote after it cuts an item branch, and
**Pull latest** on the PM branch fast-forwards it or carries its PM-only
commits onto the remote. `pm-setup` registers a merge driver that keeps
the derived `<PM root>/planning.json` from conflicting in local merges and
pulls, and makes a plain `git pull` on the PM branch fast-forward only;
GitHub's server-side merge does not run custom drivers, so a pull
request whose `planning.json` conflicts is updated locally (merge the PM
branch into it) and the next PM commit regenerates the export. Run
`pm-setup` once to register the driver. No setting is added.

Version 21 also builds the **Docs site** on a package. `pm-docs-site` now
installs `@purview-dev/pm-docs-site` (at least `0.1.0-pre.4`), and the
site is four files: `package.json`, `astro.config.ts`, `bun.lock`, and
`.gitignore`. `pm-docs-site upgrade` migrates a site built from the
templates, including one with the architecture module, onto the package.
Mermaid fences in the docs and ADR pages render as diagrams. Run
`pm-docs-site check` for an installed site. No setting is added.

Version 21 also adds `pm-engineering` and the **Engineering file**
(`<PM root>/ENGINEERING.md`, optional): the technology in use and the
principles work must follow, each pointing to the ADR that holds its
reason. `pm-init` creates the file on a fresh install; on an older install
a missing file is empty, and `pm-engineering` creates it on the first
write. `pm-lint` checks it. No setting is added.

Version 21 also lets `pm-checkpoint` (`done`) close with captures in
flight: an inbox file, risk, or ADR written mid-workflow is committed with
the record or named in a `Note`, never a reason to stop, and an item's
ADR that `pm-adr` wrote in the main worktree is found and accepted there.
No setting is added.

Version 21 also adds `pm-engineering import <path>`: it copies another
pm-skills repository's technology, principles, and the ADRs they name,
with their chains, under new IDs, through `pm-adr import` with a file
list (ADR-018). No setting is added.

Version 21 also passes the ADRs the spec names and the principles that
apply to its files to every plan handoff, has `pm-checkpoint` (`done`) run
the principles' command checks before it closes an item (a failure blocks;
a review finding is a `Note` and an inbox file), and records a package
`pm-purview` accepted in `ENGINEERING.md` when its item closes. No setting
is added.

Version 21 also moves the export to `schemaVersion` 6 (ADR-016): each brief
and inbox entry carries its `sections`, every `##` section in file order,
and the docs site gives each brief and inbox file its own page. Run
`pm-export`, and `pm-docs-site upgrade` for an installed site;
`@purview-dev/pm-docs-site` reads `schemaVersion` 6 from `0.1.0-pre.7`. No
setting is added.

Version 21 also warns when a PM commit lands on a pending pull request's
branch after its push (`Push <branch>`), in the commit's `Note` and in
`pm-resume` and `pm-rejoin`, and PM sync refreshes the export of a PM
branch that is not checked out, from a scratch copy (ADR-019). No setting
is added.

Version 21 also moves every shared rule except the skill table, the
`## Rule files` index, Read before deciding, and the Non-interruption rules
out of the managed section into `references/rules.md` (ADR-022). Every PM
skill reads `rules.md` once per session; a quick write (`pm-park` and
`pm-risk` capture, `pm-adr` `new`, `supersede`, and `accept`, and
`pm-checkpoint` `stage`, `push`, and `pop`) reads only the sections it
cites. The section is capped at 15,000 characters, and Non-interruption
rule 4 now parks `/pm-shape` typed during a workflow (rule 5) instead of
asking when to run it. `pm-help` diagnose reports a reference file the
install lacks. No setting is added.

Version 21 also moves the upgrade check onto `version.txt` in the `pm-setup`
skill folder: a resume, claim, or rejoin compares two numbers instead of
loading `upgrade.md`, so those sessions no longer pay for the full upgrade
rules. `pm-setup` and `release` keep the file equal to the start marker, and
`just validate` fails when they drift. No setting is added.

Version 21 also moves the definitions only some skills need (risk IDs and
RAG, the decisions folder and ADR IDs, the decision split, principle IDs,
the export file and schema, the docs site, revisions) out of `rules.md` into
`references/definitions.md`, which only the skills that use them cite. No
setting is added.

Version 21 also states the performance budgets the layer must keep, measured
in both this repository and an installed consumer (`npx skills add`, then
`pm-init`): the `always` session at 2,600 estimated tokens here and 2,100 installed, every other
installed session at 24,000, `just verify` at 30 seconds, a hook step at 2
seconds, a file a skill reads at one step at 5,000 estimated tokens, and a
configured handoff skill (design, plan, execute, finish) at 5,000, reported
by `just perf` when it is larger.
`scripts/performance.test.ts` builds an installed fixture and enforces the
context budgets. No setting is added.

Version 21 also supersedes ADR-022 (ADR-023): the managed section keeps only
the skill table, the `## Rule files` index, and the performance budgets. Read
before deciding and the Non-interruption rules moved into `rules.md`, which
every PM skill already reads once per session, and
`scripts/section-budget.ts` now requires `## Rule files` and
`## Performance`. No setting is added.

Version 21 also splits the rule files by when they are read (ADR-025):
`rules.md` holds the shared definitions, `workflow.md` the non-interruption,
persistence, context, asking, and communication rules, and `edits.md` the
roadmap and challenge rules. Every skill reads `rules.md` and `workflow.md`
once per session and `edits.md` only from a step that cites it. The same
version moves the product decisions log out of `STRATEGY.md` into
`PRODUCT-DECISIONS.md` (ADR-024); `pm-export` still writes
`strategy.decisions`, and an install without the file falls back to
`STRATEGY.md`. An existing install keeps its decisions in `STRATEGY.md` until
`pm-strategy` next writes; nothing needs moving by hand. No setting is added.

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

## Version 29

Every shipped skill names its observable Outcome; validation checks the
inventory. Shorter activation descriptions reserve detailed steps for the
skill body. Shared edit rules avoid reconfirming settled ordering decisions.
The managed section requires evidence, decision reuse and proportionate
brainstorming with actionable slices. File evidence can be checked against
actual bytes by the completion gate; command and human observations remain
subject to evidence and receipt validation. Zero-question behavioural
fixtures cover targeted configuration repair and cross-skill roadmap order.
No PM file or export schema change.

## Version 30

Routine skill preambles share the authoritative rules instead of restating
them. Explicitly approved decisions pass the gate without reconfirmation.
The existing journal validator retrieves latest applied decisions by
stable key or question ID and rejects new keyless questions; historical
pending questions remain resumable without rewriting the journal.
Tracked delivery receipts on rules 30 require a passing required check
named for each exact Done when bullet in the committed verified checkpoint.
Reverify unfinished items after upgrade; previous receipts on rules 26–29
retain their existing validation until upgraded. No new PM files or export
schema changes. Evaluation adapters fail closed on host errors rather than
interpreting partial stdout as a successful answer.

## Version 31

Simplified shared interaction, communication and maintenance rules.
Questions include necessary context once; separate reference legends and
mandatory escape options are unnecessary. Use settled choices, skip unchanged
proposals, and ask only material unresolved decisions. Strategy combines
milestones and focus; roadmap review skips unchanged sections. Bug routing
does not reconfirm an authorised fix. Site planning uses relevant defaults
and does not reopen unrelated AppHost decisions; verify authorised changes.
Challenge and shaping retain evidence, meaningful alternatives and visible
acceptance criteria without filler. No PM state or export schema changes.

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
