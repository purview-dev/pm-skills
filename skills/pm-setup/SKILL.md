---
name: pm-setup
description: Use when the user asks to set up pm-skills, or to update, upgrade, migrate, repair or verify it — including "update pm-skills", "upgrade everything" or "fix the planning tools" — or when an upgrade gate needs to assess migration and merge the rules into AGENTS.md or CLAUDE.md.
---

# pm-setup

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Merge managed rules into agent instructions; preserve content outside
managed markers and check installed skills.

- Source repository: `https://github.com/purview-dev/pm-skills`
- Rules to merge: `references/AGENTS-section.md`.
- The agent uses the supported `skills` CLI for authorised installation:
  `npx skills add <source> -y` (or `bunx skills add <source> -y`)

## Modes

- **assess**: read-only migration inventory, available even when an item is
  active. Run `bun <pm-setup skill>/scripts/assess.ts --root .` with optional
  `--source` paths and `--pm-root`. Follow `references/migration.md`.
  Report blockers, proposed mappings and rollback scope; no writes.
- **migration** (alias **migrate**): assess first, read `references/migration.md`, and show the
  plan; proceed with explicitly approved routine migration, ask before
  new structural imports or unresolved mappings. Preserve originals.
- **apply** (default): the operations below; no implicit import.

Assess precedes the guard; exit 1 means blocked, exit 2 means error.

## Guard

- A requested upgrade may run at a safe boundary of the owning workflow.
  Follow the scoped snapshot, ownership and resume contract in
  `references/migration.md` (also for ordinary upgrades): its Lifecycle rules
  cover install, update, migration, repair, verify and the compatibility check
  across skills, rules, export schema and docs site. An update needs no clean
  tree, `main`, idle `NOW.md` or finished item.
- This skill is the fix for the upgrade check (`<pm-setup skill>/references/upgrade.md`: Upgrading before work
  resumes), so it never runs that check.
- The only PM state this skill writes is the `Rules version` line and the
  missing `Commits` settings and approved legacy Handoffs migration in `<PM state directory>/config.md`, and,
  during an upgrade, the item fields of an active `NOW.md` (Step 5, item
  5). It never creates or edits any other PM file, and never changes a
  setting that is already written except approved legacy Handoffs migration.
- The current folder must be inside a git repository. Work in the **main
  worktree** (first path in `git worktree list`), on its current branch.
- Dirty work is allowed; never require a commit, stash or branch change.
  Assess before upgrade, review overlapping edits and snapshot exact
  write targets before applying. Stop on unresolved conflicts.

## Step 1: Choose the PM state directory

If an existing PM state-directory setting is present in a pm-skills
section, preserve it and do not ask again. Use an explicitly supplied root.
When the root is genuinely undecided, ask this choice question: `Which folder should hold the
planning files?` with the options `planning/ (recommended)` and `Type
another folder`.

- Use `planning/` if the user accepts the default.
- Accept only a repository-relative directory. Reject absolute paths, paths
  that escape the repository (such as `../private`), and anything inside
  `.git/`.
- Record the selected path in the managed rules as
  `- PM state directory: planning/`, replacing `planning/` with the user's
  selection. This setting is the source of truth used by all `pm-*` skills.

## Step 2: Inventory (read-only)

Read-only. Run assess for existing installs/migrations; use its section
state (current, refresh, overlap, missing). Never bypass blockers.

1. **Agent files:** whether `AGENTS.md`, `CLAUDE.md`, and
   `.claude/CLAUDE.md` exist at the repository root. For each one, record
   its line endings (LF or CRLF), whether it starts with a UTF-8 BOM, and
   whether it ends with a newline.
2. **Imports:** whether `CLAUDE.md` contains a line `@AGENTS.md`.
3. **Existing merge and versions:** whether any agent file contains
   `<!-- pm-skills:start`, and whether that marker still carries a
   `version=` value (a legacy install, before version 6); whether any agent
   file contains the section heading `## Project management layer` without a
   start marker (a stranded section); the number in `version.txt` (the
   skills version); and `Rules version`
   in `<PM state directory>/config.md`, if that file exists. A legacy
   marker's `version=` counts only when `config.md` records none.
4. **Installed skills:** for each of `pm-setup`, `pm-analyse`, `pm-verify`, `pm-debug`, `pm-test`, `pm-code-review`,
   `pm-delegate`, `pm-worktree`, `pm-skill`, `pm-accept`, `pm-specify`, `pm-explore`, `pm-design`, `pm-plan`, `pm-execute`, `pm-init`, `pm-resume`, `pm-rejoin`,
   `pm-next`, `pm-up-next`, `pm-park`, `pm-bug`, `pm-risk`, `pm-adr`, `pm-engineering`,
   `pm-shape`, `pm-discover`, `pm-strategy`, `pm-purview`, `pm-checkpoint`,
   `pm-ship`, `pm-pause`, `pm-revise`, `pm-review`, `pm-item`, `pm-board`, `pm-roadmap`,
   `pm-status`, `pm-export`, `pm-lint`, `pm-docs-site`, and `pm-help`, check that a
   `SKILL.md` exists.
   - First run `npx skills list` (or `bunx skills list`), if either runs.
   - Otherwise check `.agents/skills/<name>/`, `.claude/skills/<name>/`,
     and `.github/skills/<name>/` in the repository, then
     `.agents/skills/`, `.claude/skills/`, and `.copilot/skills/` in the
     user's home folder.
   - A symlink counts. A user-level install counts.
5. **PM state:** whether the selected directory contains PM state
   (`config.md` and `NOW.md`). If it does, record which of `STRATEGY.md`,
   `briefs/`, `research/`, and `RISKS.md` are missing (created on first
   use by version 4 skills, and `RISKS.md` by `pm-risk`). Also run `git check-ignore -q <directory>`. If the
   directory is ignored by git, record it as a warning.
6. **Workflow skills:** inspect the configured Handoffs table, or the
   native template when not initialised. The native stages are pm-design,
   pm-plan, pm-execute and pm-ship; all ship here. Detect known legacy external
   rows (including executing-plans in execute) and propose replacing those rows with the native equivalent
   from the template. Preserve custom rows, output locations and existing
   spec/plan files. Report missing custom skills; never install them.
7. **Conflicting instructions:** search the agent files (case-insensitive)
   for `brainstorm`, `always invoke`, `TODO.md`,
   `backlog`, `roadmap`, `task list`, `ideas`, `parking lot`,
   `commit automatically`, `auto-commit`, `worktree`, `type yes`,
   `reply with`. Read each match in context. It is a conflict only if
   following it would break a Non-interruption rule in
   `references/AGENTS-section.md`. For example:
   - "Always brainstorm new ideas immediately" conflicts with rule 5.
   - "Track tasks in TODO.md" is a second task system, which conflicts with
     the configured PM state directory as the single source of truth.
   - "Commit after every change", applied to source, specs, or plans,
     conflicts with rule 6. Only the PM root is committed, by a PM commit.
   - "Ask the user to type yes to continue" conflicts with Asking the
     user.
8. **Outside ADR folder (read-only).** Runs in every mode, whether or not
   `<PM state directory>/config.md` exists. When `<PM state
   directory>/decisions/` does not exist and one of `docs/adr/`,
   `docs/decisions/`, `doc/adr/`, or `docs/architecture/decisions/` does,
   take the first that exists, in that order, and record the Note
   `Existing ADRs in <folder>; import available with approval.`, or, when
   `config.md` does not exist, `Existing ADRs in <folder>; import available
   after delivery planning is initialized.` (ADR-001).
   Otherwise the Note is `none`. The plan (Step 4) and the output show it,
   so an already current install, which stops after the plan, prints it
   too. No question, no write.

## Step 3: Choose the target file

| Found | Target for the section | Extra change |
| --- | --- | --- |
| Markers already in a file | That file (replace in place) | None |
| `AGENTS.md` and a `CLAUDE.md` that imports it | `AGENTS.md` | None |
| `AGENTS.md` and a `CLAUDE.md` that does not import it | `AGENTS.md` | Append `@AGENTS.md` to `CLAUDE.md` |
| `AGENTS.md` only | `AGENTS.md` | None |
| `CLAUDE.md` only | `CLAUDE.md` | None |
| Neither | New `AGENTS.md` | New `CLAUDE.md` containing `@AGENTS.md` |

If only `.claude/CLAUDE.md` exists, treat it as `CLAUDE.md`.

## Step 4: Assess and apply authority

Show the scoped plan. Explicit setup/apply or an authorised upgrade gate
approves routine non-conflicting changes; proceed after snapshot checks
without redundant confirmation, including in manual mode for this boundary.
Ask only for unresolved overlapping edits, missing settings/required facts,
new scope or unapproved structural migration. Assess never writes.
Equal versions with a changed managed section are a refresh, not an
upgrade; normalize line endings, installed marker and configured root.
If nothing needs changing, report current and stop without writes.

```markdown
## pm-setup plan

- Mode: install | upgrade v<old> to v<new> | refresh v<n> | repair (re-wrap the section) | reinstall (section missing, recorded v<n>) | already current (nothing to do)
- Target: <file> (<append section | replace between markers | wrap the stranded section>)
- Extra: <@AGENTS.md import added to CLAUDE.md | none>
- Skills: <n> of 42 installed. Missing: <names | none>
- Rules version: <v<n> recorded | not recorded | legacy v<n> in the marker | PM state not initialised>
- Workflow framework: <native | custom | migration proposed | missing>
- Workflow skills: <n> of <total> installed. Missing: <names | none>
- PM state directory: <path>
- Active item fields: <backfill R-NNN from <sha> | ask (claim commit not found) | none>
- Note: <Existing ADRs in <folder>; import available with approval. | Existing ADRs in <folder>; import available after initialization. | none>

## Conflicts in your existing instructions

| File:line | Text (short) | Rule | Proposed |
| --- | --- | --- | --- |
| AGENTS.md:42 | "Always brainstorm" | 5 | Leave it: the pm section puts pm-park first. |

## Not changed

- Everything outside the pm-skills markers.
- <PM state directory> (not created by setup), except NOW.md's active
  item fields when Step 5, item 5 backfills them.
```

Rules for this step:

- If there are no conflicts, omit the Conflicts section.
- For each conflict, the default proposal is **Leave it**. The managed
  section already states precedence. Offer to edit a conflicting line only
  if the user asks, and then ask one choice question per line: `Change this
  line?` with the options `Leave it (recommended)` and `Change it` (free
  text).
- If skills are missing, report the exact set. Install or update them with the
  supported skills CLI when authorised; otherwise report the prerequisite
  without suggesting a redundant update.
- List exact legacy Handoffs rows; apply known defaults within approved
  migration scope. Preserve custom rows and ask only for unresolved mappings.
- If the PM state directory is ignored by git, add `Warning: <directory> is
  ignored by git, so PM state will not be committed.`
- If the mode is "already current" and no skills are missing, stop after the
  plan; its `Note` line is the Step 2, item 8 result.

## Step 5: Apply within approved scope

1. **Section.** Read `references/AGENTS-section.md`.
   - If no setting existed, replace its default `PM state directory` value
     with the path chosen in Step 1.
   - If a setting existed, preserve its current value.
   - Write the start marker as `<!-- pm-skills:start -->`, with no version.
     The version of record is written to `config.md` in item 3.
   - Upgrade and refresh: text between the markers is managed content, never a
     user edit. Run `bun <pm-setup skill>/scripts/section.ts apply --root .`:
     it replaces only that block and reports `current` when unchanged. By
     hand, replace `<!-- pm-skills:start` through `<!-- pm-skills:end -->`
     and change nothing else.
   - Repair: when the section heading exists without a start marker, wrap
     the existing section instead of appending. Insert the start marker
     before the heading `## Project management layer` and the end marker
     after the last line of the section's final heading, `## Performance (mandatory)`,
     which runs to the next level-two heading (`##`) that is not one of the
     section's own headings, or to the end of the file. Then replace the
     text between the markers with the reference. Never leave two copies of
     the section.
   - Install or reinstall: append to the end of the target file. If the
     file does not end with a newline, add one, then a blank line, then the
     section.
   - Match the target file's existing line endings and BOM. Do not
     re-wrap, re-indent, or reformat any existing line.
2. **Import.** If Step 3 calls for it, append `@AGENTS.md` on its own line
   at the end of `CLAUDE.md`, preceded by one blank line.
3. **Version of record.** If `<PM state directory>/config.md` exists, set
   `Rules version` to the skills version from `version.txt`, and create the
   `## Install` section when it is missing. This is the migration: a legacy
   `version=` in the old marker becomes this line, and the marker is
   rewritten without it. Change nothing else in the file. If the file does
   not exist, say `PM state not initialised: pm-init records Rules version.`
4. **PM config check.** Apply the approved legacy Handoffs row migration before checking the table. Preserve custom rows, historical paths and active Spec/Plan references.

    If `<PM state directory>/config.md` exists, check
   that each skill in its Handoffs table exists, and report any that is
   missing. Then check the `Commits` section (added in version 5) for
   `PM state commit`, `PM branch`, and `Export on commit` (version 14).
   For each missing setting, ask one choice question and write the answer
   under `## Commits`, creating the section before `## Last review` when it
   is missing:
   - `PM state commit`: `When a skill writes planning files, how should
     they be committed?` with `Commit automatically (recommended)`, `Ask me
     each time`, and `Never commit`, written as `always`, `ask`, or
     `never`.
   - `PM branch`: `Which branch should PM state land on?` with the
     repository's default branch (found as in `pm-init` step 2) marked
     `(recommended)`, and the current branch when it differs.
   - `Export on commit`: `Should a PM commit refresh planning.json?` with
     `Refresh only what changed (recommended)`, `Refresh it all`, `Refresh
     it when it exists`, and `Never refresh it`, written as `targeted`,
     `always`, `if present`, or `never`.

   These questions do not count against the one question in Step 4. Do not
   edit anything else in the file.
5. **Active item fields (version 20).** If `<PM state directory>/NOW.md`
   is `Status: active` and lacks `Owner`, first check its `Session`
   against the current session (`git branch --show-current`). When it
   does not match, this is another session's claim (Non-interruption
   rule 7): report `NOW.md's active item is on <Session>, not this
   session; not backfilled.` and skip this item. Otherwise find the claim
   commit: `git log --format=%H --grep="^docs(pm): claim <ID>" -1 <Session
   branch>`. When found, read
   `git show <commit>^:<PM state directory>/ROADMAP.md`, take that item's
   `Serves`, `Owner`, `Size`, `Depends on`, and `Revisits` from its block,
   and write them to `NOW.md` after `Milestone`, defaulting any field the
   block itself lacks (`Owner` `agent`, `Depends on` `none`, `Revisits`
   empty) rather than asking. When the claim commit or the item's block
   cannot be found, ask one choice question per missing value (`Owner`:
   `agent`, `user`, `both`; `Size`: `S`, `M`, `L`; `Serves`: the `V` lines in
   `VISION.md`), set `Depends on: none` and `Revisits:` empty, and show the
   five values. `pm-setup` does not commit this: the next PM commit carries
   `NOW.md`, like the `Rules version` line.
6. **Merge driver (version 21).** If `<PM state directory>/planning.json`
   exists, or `Export on commit` is `always` or `targeted`, register the merge driver
   that keeps the derived export from conflicting in local merges
   (`<pm-setup skill>/references/sync.md`: PM sync): run `bun <pm-next skill>/scripts/sync.ts driver --root .
   --pm-root <PM state directory>`, which appends
   `<PM state directory>/planning.json merge=pm-export` to `.gitattributes`
   (creating it when missing) and sets `merge.pm-export.name`,
   `merge.pm-export.driver` (`true`), and `branch.<PM branch>.mergeOptions`
   (`--ff-only`, so a plain `git pull` on the PM branch never merges) in the
   repository's git config. Show
   its line. Without Bun, use an equivalent authorised local tool or
   report the concrete blocker. `pm-setup` does not commit
   `.gitattributes` under PM commit policy; it is outside the PM root.

When upgrading to version 26, schema 6 needs a full pm-export write.
Include the refresh in the scoped plan; execute it when authorised and
compatible, preserving unrelated state. Otherwise report the blocker.

## Step 6: Verify

1. Compare against the pre-write snapshots, not HEAD; only approved
   changes may differ. On failure follow the scoped rollback contract
   in `references/migration.md`. Never restore dirty paths from HEAD.
2. Check that the start marker and end marker each appear exactly once,
   across all agent files, and that the start marker carries no
   `version=`. Check that `config.md`, if changed, differs only in its
   approved `Rules version`, `Commits` and Handoffs changes.
   Check that `NOW.md`, if changed, differs only in the five item fields
   backfilled in Step 5, item 5, and that `.gitattributes`, if changed,
   differs only by the merge driver line from Step 5, item 6.
3. With a markdownlint config, run `npx markdownlint-cli2 <files>` (or
   `bunx markdownlint-cli2 <files>`) on the changed files and report it.

## Output

```markdown
## pm-setup done

- Target: <file> (<installed | upgraded to v<n> | refreshed v<n> | repaired>)
- Skills: <42 of 42 installed | missing: names>
- Workflow skills: <n of n installed | missing: names>
- Rules version: <v<n> recorded in <PM root>/config.md | legacy v<n> migrated | PM state not initialised>
- Diff check: only the managed section changed, plus the Rules version line, any added Commits settings, and any backfilled NOW.md item fields
- Commits: <PM state commit <value>, Export on commit <value> | PM state not initialised>
- PM state: <not initialized | current | missing version 4 files: names>
- Upgrade gate: <cleared, rules at v<n> | unchanged>
- Note: <Existing ADRs in <folder>; import available with approval. | Existing ADRs in <folder>; import available after initialization.>; <.gitattributes changed: review its migration diff>; or none

## Next

- <Next outcome, status and observable check; omit if none>

```

Execute authorised install/commit operations yourself under migration
policy. If installation is authorised and missing shipped skills are found,
install and re-inventory before declaring success; do not install custom
skills implicitly. Setup alone does not authorise initialisation, product
strategy, item completion or publication. When setup is a dependency of
an ongoing authorised operation, return directly to its recorded boundary.
For standalone setup, report completion (or the concrete blocker) and any
preserved paused item. If a genuine separate permission is needed, ask for the
outcome, not the command.

## Upgrading later

1. `npx skills update` updates the skill files.
2. Run `pm-setup` again; it replaces the marked section when it changed.
