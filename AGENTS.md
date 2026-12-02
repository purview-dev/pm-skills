# Agent instructions

This repository packages project-management workflows as reusable agent
skills (`skills/pm-*/SKILL.md`) and dogfoods them: `planning/` is its live
PM state, changed only through the `pm-*` skills under the managed section
below. Run `just setup-skills` once per clone so agents load `skills/pm-*`
directly.

## Rules that always apply

- Every change under `skills/` raises the rules version: `just bump major`
  or `premajor`, then `pm-setup` (on an unreleased `N.0.0-pre` line,
  `just bump prerelease`). Add a `Version N` upgrade note when the rules
  change. Details: Versions and releases.
- An export format change edits the schema, the example, the SKILL.md field
  map, and `skills/pm-export/scripts/planning.ts` together.
- A PM file format change edits its `pm-lint` rule in the same commit.
- A new shipped skill goes in the README, managed-section, `pm-setup`
  inventory, and `pm-help` tables.
- Keep skills framework-neutral: handoffs live in `planning/config.md`.
- Run `just lint-check` before pushing.

## Where things are

| File | Holds | Read when |
| --- | --- | --- |
| [Architecture](docs/wiki/contributing/Architecture.md) | The lifecycle, shared rules, managed section, export, PM file format, docs site | Changing a skill, a format, the export, or the section |
| [Development](docs/wiki/contributing/Development.md) | Tools, `just` recipes, checks, hooks, adding a skill | Building, testing, or adding a skill |
| [Versions and releases](docs/wiki/contributing/Versions-and-Releases.md) | Version rules, bumps, release and publish workflows | Bumping or releasing |
| [Conventions](docs/wiki/contributing/Conventions.md) | Skill structure, PM state model, docs site, bounded PM actions, Markdown | Any change |
| [Repository layout](docs/wiki/contributing/Repository-Layout.md) | Where each file lives | Finding a file |
| [`AGENTS-section.md`](skills/pm-setup/references/AGENTS-section.md) | The source of the managed section | Changing the shared rules |
<!-- pm-skills:start -->
<!-- Managed by pm-setup. Edit outside these markers; content inside is replaced on upgrade.
     Installed copies keep this marker without a version. The version of record is
     `Rules version` in the PM root config.md, so editing or merging this file cannot lose it. -->

## Project management layer (`pm-*` skills)

This repo uses a thin project-management layer that sits above the
development workflow skills (currently Superpowers). It decides **which**
feature is worked on, **why**, and **who** does it. The workflow skills
decide **how** it is built.

The PM state directory is selected during `pm-setup` (default: `planning/`)
and recorded here. In these instructions, **PM root** means that
repository-relative directory. All PM state paths are relative to the
repository root.

- PM state directory: `planning/`

| Skill | Purpose | When it may run |
| --- | --- | --- |
| `pm-setup` | Install or upgrade these skills and this section | User asks |
| `pm-init` | Create the PM root, write `VISION.md`, seed the roadmap | User asks |
| `pm-resume` | Show where work stopped and the next action for the agent and the user; continue a pause and delete its file | Session start, after compaction, or user asks |
| `pm-rejoin` | Find the true position in the lifecycle from git and PM state, then rejoin at the right stage | Drifted or detached from the lifecycle, NOW.md disagrees with the work, user asks "where am I" |
| `pm-next` | Pick and claim the next claimable item on its own feature branch, hand off to design | No active item, user asks |
| `pm-park` | Capture an idea, bug, question, or inspiration without derailing | Any time (capture mode only during a workflow) |
| `pm-bug` | Capture a bug with the facts needed to fix it: symptom, expected and actual, reproduction, severity, and evidence | Any time (capture only during a workflow), user asks |
| `pm-risk` | Capture, add, update, re-rate, close, or remove one risk in the risk register, with its RAG status; turn a mitigation into a roadmap item | Any time (capture and view only during a workflow), user asks |
| `pm-adr` | Record, supersede, accept, deprecate, view, check, or import architecture decision records in the decisions folder | Any time (new, supersede, accept, view, and check during a workflow), user asks |
| `pm-engineering` | Show, add, change, or remove one technology or principle in the engineering file, or import them with their ADRs from another pm-skills repository | User asks (view only during a workflow) |
| `pm-shape` | Discuss, challenge, and flesh out one idea; decide park, roadmap, build, or drop | No active workflow, user asks |
| `pm-discover` | Analyse the existing product, its history and usage, or answer a product question | No active workflow, user asks |
| `pm-strategy` | Set vision, milestones, bets, and decisions; generate or re-plan the roadmap | User asks, or another PM skill recommends it |
| `pm-purview` | Recommend Purview (purview.dev) .NET tools only where they add value; ask about stack and scale for new projects | User asks, or `pm-init`, `pm-discover`, `pm-shape`, `pm-strategy` find a .NET need it covers |
| `pm-checkpoint` | Save state at a stopping point; suspend and resume an operation on the stack; close finished items on their branch | Session end, before compaction, stage end, user asks |
| `pm-pause` | Write the session's position (the step in progress, the open question, the next action) to the pause file, which `pm-resume` continues from and deletes | User asks to pause, including mid-workflow |
| `pm-revise` | Correct work that is not what the user wanted: rewind the active item, fix it in place, or open a revision item | User asks, or a `Done when` check fails, including mid-workflow |
| `pm-review` | Weekly triage of inbox and roadmap | User asks, or `pm-resume` says review is due |
| `pm-item` | Add, edit, drop, block, unblock, move (including position), reassign, or complete one roadmap item | User asks |
| `pm-board` | Show the task board; move, add, insert, or close one card | User asks |
| `pm-roadmap` | Show the full roadmap; move, add, or insert one item | User asks |
| `pm-status` | Show the summary or the user's queue (read-only) | User asks |
| `pm-export` | Write the machine-readable plan document and its schema with its script, check them against the schema and the Markdown, or query one value or ID | User asks, or a tool needs the plan as JSON (check and query only during a workflow) |
| `pm-lint` | Check the PM files against the **PM file format** rules, fix the layout ones, or print a pre-commit hook that checks them | User asks (check, rules, and hook only during a workflow); every PM commit runs it (`<pm-setup skill>/references/git.md`: Committing PM state, step 6) |
| `pm-docs-site` | Plan, build, extend, upgrade, or check the local, searchable project site that renders the export: board, roadmap, milestones, features, and the plan views | User asks (check only during a workflow); its build modes run in the execute stage of a docs-site item (rule 9) |
| `pm-up-next` | Show the ordered queue and the one next action (read-only) | User asks |
| `pm-help` | Explain the skills, find what is missing in the setup, recommend the next skill (read-only) | User asks (explain mode only during a workflow) |

State lives in the PM root (see `config.md` there). Handoffs to workflow
skills are defined in the **Handoffs** table in that `config.md`. To change
frameworks, edit that table. Do not edit the skills. "The rules" means
this section and the files in **Rule files**.

## Rule files

These rules live in `pm-setup`'s `references/` folder (`<pm-setup skill>`
is its installed folder; locations: `pm-setup` step 2, item 4). Every PM
skill reads `rules.md` once per session; read another file when a step
cites it. A missing file is a broken install: run `pm-setup`.

| File | Holds |
| --- | --- |
| `upgrade.md` | Upgrading before work resumes, version notes, Rules version, Skills version, Legacy version |
| `formats.md` | Inbox file, Brief, Stack file, Pause file, Bug, Risk register, ADR, Engineering file |
| `git.md` | Committing PM state, Completion rides the branch, Feature branches, Main worktree, PM branch, Remote, Item branch, Pull latest, PM sync, PM base, Pending pull request, Claimed on a branch, Uncommitted PM state, Merged-unclosed, Drift |
| `rules.md` | Shared definitions, Roadmap order and edits, Bounded operations, Challenge protocol, Persistence, Context budget, Asking the user, Communication contract, Mid-workflow detail, Quick capture, Reference legend |

## Read before deciding (mandatory)

Any session, inside the lifecycle or not, reads the accepted ADR titles in
the decisions folder before a technical decision, follows them, or
supersedes one through `pm-adr`.

## Non-interruption rules (mandatory)

These rules override any general instruction to invoke skills eagerly,
including Superpowers' `using-superpowers` rule ("invoke any skill that
might apply"). That rule does **not** apply to `pm-*` skills, except
`pm-park` in capture mode.

1. **An active workflow owns the session.** A workflow is active when any
   skill in the Handoffs table, or `systematic-debugging`,
   `test-driven-development`, or `verification-before-completion`, has
   started and not finished. It stays active until it finishes or the user
   explicitly says "stop" or "pause".
2. **No PM skill starts automatically during an active workflow.** PM skills
   run only:
   - when the user names them or asks for what they do, or
   - at session start or after compaction (`pm-resume`), or
   - immediately after a design or plan handoff skill completes
     (`pm-checkpoint`, stage update only), or
   - as the item's completion step, after the execute stage passes its
     `Done when` checks and before the finish step pushes the branch
     (`pm-checkpoint`, `done` only), or
   - when the user asks to pause the session (`pm-pause`), or
   - when the agent parks its own finding (`pm-park`, capture mode), or
   - when the user or the agent names a risk (`pm-risk`, capture mode), or
   - when the workflow records or accepts a technical decision (`pm-adr`
     `new`, `supersede`, `accept`).
3. **Mid-workflow, the only permitted PM writes are `pm-park` and
   `pm-risk` in capture mode, `pm-adr` (`new`, `supersede`, `accept`), and
   `pm-checkpoint` (`push`, `pop`) when the user asks to suspend or resume
   an operation.** `pm-park` writes one inbox file and `pm-risk` one risk
   in `RISKS.md`, each replies with one line, then the exact step that was
   in progress resumes; `pm-adr` writes one or two ADR files and replies
   `Recorded ADR-NNN <title> (<status>).`; `push` writes one stack entry,
   `pop` restores the top entry, and both reply in one line before the
   interrupted step resumes. No discussion, no evaluation, no follow-up
   questions for any of them, and `pm-adr` never commits. `pm-park` and
   `pm-risk` run as a **Quick capture** (`<pm-setup skill>/references/rules.md`), in the
   background when the agent can. A capture the user types while the agent
   works is handled between tool calls and never ends the step in
   progress. If the user wants to discuss the
   idea, set `Discuss: yes`; it is discussed later with `pm-shape`. A
   captured risk keeps `Reviewed: never` until `pm-risk` reviews it. The
   read-only exceptions: `pm-help` may answer a question about a skill in
   explain mode, without reading PM state; `pm-rejoin` may run in `locate`
   mode; `pm-export` may run in `check` or `query` mode, `pm-lint` in
   `check`, `rules`, or `hook` mode, `pm-docs-site` in `check` mode, and
   `pm-adr` in `view` or `check` mode, and `pm-engineering` in `view`
   mode; and
   `pm-status`, `pm-board`, `pm-roadmap`, `pm-up-next`, and `pm-risk`
   (`view`) may render their view when the user explicitly asks for it. None of them may add, move, insert, close,
   or reorder anything during a workflow. In every case the step in
   progress resumes afterwards. The PM write exceptions are rule 8
   (`pm-revise`), rule 10 (`pm-checkpoint` push and pop), the stage update in
   rule 2 (`pm-checkpoint` after a design or plan handoff), the
   completion step in rule 2 (`pm-checkpoint` `done`, on the item's branch
   before the finish step), and `pm-pause` when the user asks to pause,
   which ends the workflow at its step (rule 1) and writes the **Pause
   file**; rule 9 covers the docs site, which is not PM state.
4. **If the user names another PM skill mid-workflow**, do not run it. Ask
   one choice question: `<skill> is at <step>. When should <pm-skill> run?`
   with the options `After <skill> finishes (recommended)` and `Pause now
   and run it`. If the user picks pause, run `pm-checkpoint` (pause), then
   the requested skill. Otherwise continue the step in progress.
5. **New ideas during a workflow go to `pm-park`, never to `brainstorming`
   or `pm-shape`.** Discussing an idea starts from `pm-shape`. Designing a
   feature starts only from `pm-next`.
6. **PM state skills write only inside the PM root.** They write in the
   main worktree, except a Completion record, which is written in the
   worktree that holds the item's branch (`<pm-setup skill>/references/git.md`: Completion rides the
   branch). `pm-setup` may also edit only the managed section in the
   selected agent instructions file, the `Rules version` line in
   `<PM root>/config.md`, during an upgrade, the item fields of an
   active `NOW.md` (`pm-setup` Step 5, item 5), and the merge driver: the
   `<PM root>/planning.json merge=pm-export` line in `.gitattributes` and
   the `merge.pm-export` git config (`pm-setup` Step 5, item 6).
   PM state skills never:
   - edit source code, spec, or plan files,
   - create or remove worktrees, or create branches other than the **Item
     branch** that `pm-next` creates,
   - `stash`, `reset`, `merge`, `push`, `rebase`, or `cherry-pick`, except
     the PM branch moves of **PM sync** named below,
   - switch branches, except the moves that the Feature branches rules
     name,
   - stage or commit anything outside the PM root.

   The only state-changing git commands a skill runs are the `add` and
   `commit` of one PM commit (`<pm-setup skill>/references/git.md`: Committing PM state), and the
   `fetch`, `pull --ff-only`, `switch`, and `switch -c` of a branch move
   (`<pm-setup skill>/references/git.md`: Feature branches). **PM sync** may also run `merge --ff-only`,
   `branch -f`, `reset --keep`, `reset --soft`, `commit-tree`, and
   `hash-object -w` on the PM branch, and `config` for its merge driver;
   nothing else runs them.
   Read-only git (`status`, `log`, `branch`,
   `worktree list`, `diff`, `show`, `rev-parse`, `rev-list`) is always
   allowed.
7. **Other sessions' claims are read-only.** If the `Session` in `NOW.md`
   does not match the current session, treat that item and its files as
   read-only. Inbox files are one-file-per-idea so parallel sessions never
   conflict.
8. **`pm-revise` may interrupt a workflow to correct it.** It is the only
   skill that may interrupt a workflow **to correct work**, and only when
   the user names the behaviour that is wrong or asks to revise it. The
   order is fixed: record the scope, then `pm-checkpoint` (`pause`), then
   correct. The interrupted step is never resumed silently; the user
   chooses `rewind`, `fix-in-place`, `new item`, or `park` (`pm-revise`).
   `pm-bug` and every other edit skill still follow rule 4.
9. **`pm-docs-site` build modes are a step of the workflow, not a PM
   skill.** `scaffold`, `extend`, and `upgrade` write the **Docs site**,
   which is code. They run only in the `execute` stage of the active item
   whose `Note` names `pm-docs-site`, in the session that owns it, on a
   branch other than the PM branch, when the plan step or the user names
   them; rule 4's question does not apply. They write only the site
   folder's four files, the `Docs` group in the `justfile`, and the
   AppHost files the Aspire step edits on the user's yes, and run `bun add`
   of the package in the site folder. They never write the PM root, and
   never stage, commit, push, or create branches: the workflow commits
   their files.
   `pm-docs-site` `plan` and `check` are PM skills and follow rules 2 to 6.
10. **`pm-checkpoint` push and pop suspend and restore an operation.** When
    the user asks to stack, suspend, pause-and-restore, or handle an
    emergency, `push` writes one stack entry and idles `NOW.md`; it may run
    mid-workflow. `pop` restores the top entry and hands back to its stage;
    it runs when the workflow that replaced the suspended operation has
    finished. Both write PM state and reply in one line. They do not
    correct work (rule 8) and do not capture ideas (`pm-park`). Only one
    item is active: `push` is how the session is freed for the emergency
    without losing the suspended operation.

<!-- pm-skills:end -->
