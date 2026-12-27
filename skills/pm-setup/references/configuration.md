# Configuration

Read when `pm-init` creates `config.md`, when `pm-setup` configures an
installation, or when the user asks to set, update, or reset pm-skills
settings.

`<PM root>/config.md` is the source of truth. Its user-editable settings are
`Handoffs`, `Limits`, `Commits`, `Interaction`, and `Landing`. `Install`
(`Rules version`) is managed by `pm-setup`, `Last review` (`Date`) is review
state, and the PM root is chosen in `pm-setup` Step 1; never ask about those
here.

## Settings and defaults

| Key | Section | Label | Default | Allowed values |
| --- | --- | --- | --- | --- |
| `maxNext` | Limits | Max items in Next | `5` | whole number |
| `reviewCadence` | Limits | Review cadence | `7 days` | `<n> days` |
| `inboxThreshold` | Limits | Inbox size that triggers a review prompt | `10` | whole number |
| `blockedStale` | Limits | Blocked item is stale after | `14 days` | `<n> days` |
| `boardDoneDays` | Limits | Board shows items done in the last | `14 days` | `<n> days` |
| `branchPattern` | Limits | Branch name pattern | `` `feat/<id>-<slug>` `` | backticked pattern containing `<id>` |
| `pmStateCommit` | Commits | PM state commit | `always` | `always`, `ask`, `never` |
| `pmBranch` | Commits | PM branch | repository default branch | branch name |
| `exportOnCommit` | Commits | Export on commit | `targeted` | `always`, `if present`, `targeted`, `never` |
| `mode` | Interaction | Mode | `hybrid` | `manual`, `hybrid`, `autonomous` |
| `landingHost` | Landing | Host | `auto` | `auto`, `github`, `azure-devops` |
| `landingMerge` | Landing | Merge | `manual` | `manual`, `auto` |
| `landingMergeMethod` | Landing | Merge method | `squash` | `squash`, `merge`, `rebase` |
| `landingFixAttempts` | Landing | Fix attempts | `2` | whole number |
| `landingCheckTimeout` | Landing | Check timeout | `30 minutes` | `<n> minutes` |

`Landing` `Merge: auto` is standing authority for the finish step after a
verified completion: `pm-checkpoint` (`done`) invokes `pm-ship` (`land`)
automatically in every interaction mode, within `Host`, merge method,
`Fix attempts`, and `Check timeout`. `Merge: manual` (the default) leaves
push, publish, and merge to the requested scope and interaction mode.

The `Handoffs` default is the native table in the `pm-init` template: `design`
→ `pm-design`, `plan` → `pm-plan`, `execute` and `execute-fallback` →
`pm-execute`, and `finish` → `pm-ship` (`land`), with its output locations. A
custom row names another installed skill or output location. The repository
default branch comes from `git symbolic-ref --short refs/remotes/origin/HEAD`
(strip any `origin/`), else `main`, then `master`, then the current branch.

## Read, set, and reset

The bundled script reads and writes the scalar settings without changing
comments, Handoffs rows, other sections, BOM, or line endings:

- `bun <pm-setup skill>/scripts/config.ts show --root . --pm-root <PM root>
  [--format json]` prints each key's `value` (the default when absent),
  `default`, `present`, `isDefault`, the `missing` and `invalid` keys, the
  `Handoffs` `state` (`native`, `custom`, `missing`) and rows, `complete`, and
  `allDefault`.
- `bun <pm-setup skill>/scripts/config.ts apply --root . --pm-root <PM root>
  --set key=value ... --reset key ...` validates and writes the named keys;
  `--set` quotes a value containing spaces (`--set "landingCheckTimeout=45
  minutes"`). `--reset key` restores that setting's default, and `--reset
  handoffs` restores the native Handoffs table. It creates a missing section
  or field in its canonical place and prints the changed keys as JSON.
- `bun <pm-setup skill>/scripts/config.ts reset-all --root . --pm-root <PM root>`
  restores every scalar setting and the native Handoffs table to defaults.
- An invalid value fails with a non-zero exit and writes nothing. Format
  Handoffs custom rows by editing only the table rows in the `## Handoffs`
  section.

## Configuration interview

Follow `<pm-setup skill>/references/workflow.md` (Asking the user). Use the
interactive question tool, read current values first with `show`, and never
guess a stored value. Ask in section order Handoffs, Limits, Commits,
Interaction, Landing, with at most four independent questions per prompt.
Every question offers its allowed values, the recommended option first
labelled `(recommended)`; free text covers any other allowed value.

### Setting the configuration (`pm-init`)

Ask every question below, with the default first as `(recommended)`:

- **Handoffs:** `Which workflow skills should run design, plan, execute and
  finish?` — `Use the native pm-skills handoffs (recommended)` and `Configure
  custom handoffs`. On custom, ask each stage for its skill and output location
  and write those rows.
- **Limits:**
  - `How many items may sit in Next?` — `5 (recommended)`; free text whole number.
  - `How many days between reviews?` — `7 days (recommended)`; free text `<n> days`.
  - `How many open inbox files trigger a review prompt?` — `10 (recommended)`; free text whole number.
  - `After how many days is a blocked item stale?` — `14 days (recommended)`; free text `<n> days`.
  - `How many days of done items should the board show?` — `14 days (recommended)`; free text `<n> days`.
  - `Which branch name pattern should items use?` — `feat/<id>-<slug> (recommended)`; free text pattern containing `<id>`.
- **Commits:**
  - `When a skill writes planning files, how should they be committed?` —
    `Commit automatically (recommended)` (`always`), `Ask me each time`
    (`ask`), `Never commit` (`never`).
  - `Which branch should PM state land on?` — `<default branch>
    (recommended)` and the current branch when it differs; free text branch.
  - `Should a PM commit refresh planning.json?` — `Refresh only what changed
    (recommended)` (`targeted`), `Refresh it all` (`always`), `Refresh it when
    it exists` (`if present`), `Never refresh it` (`never`).
- **Interaction:** `How should the agent interact by default?` — `Hybrid
  (recommended)` (`hybrid`), `Human-led` (`manual`), `Autonomous`
  (`autonomous`).
- **Landing:**
  - `Which host should pm-ship use for pull requests?` — `Detect
    automatically (recommended)` (`auto`), `GitHub` (`github`), `Azure DevOps`
    (`azure-devops`).
  - `After an item completes, should pm-ship push, open the pull request, and
    merge it automatically?` — `Leave shipping to me (recommended)`
    (`manual`), `Land automatically` (`auto`: standing authority for
    `pm-ship` after completion, within this Landing policy).
  - `Which merge method should pm-ship use?` — `Squash (recommended)`,
    `Merge commit` (`merge`), `Rebase` (`rebase`).
  - `How many fix attempts after failed checks?` — `2 (recommended)`; free
    text whole number.
  - `How long may one pm-ship run wait for checks?` — `30 minutes
    (recommended)`; free text `<n> minutes`.

### Updating or resetting (`pm-setup`)

- On an existing configuration, ask the same questions with the current
  value first as `Keep <label>: <current> (recommended)`. When the current
  value differs from the default, add `Reset <label> to default: <default>` as
  an option; otherwise the default is the recommended option. A custom
  Handoffs table offers `Keep current Handoffs (recommended)` and `Reset
  Handoffs to native pm-skills`.
- When the user names specific settings (for example "set interaction to
  manual" or "reset landing to defaults"), change only those settings without
  asking the rest. Scalar changes use `apply`; Handoffs custom rows are edited
  directly and a Handoffs reset uses `--reset handoffs`.
- When the user asks to reset all settings to defaults, run `reset-all` and
  validate without asking each question.
- During a `pm-setup` apply or upgrade, run the full interview when any
  setting or Handoffs row is missing or invalid; otherwise leave `config.md`
  unchanged. The `configure` mode always runs the full interview unless the
  user named specific settings or asked for a reset-all.
- A missing setting takes its default as the current value; never write a
  setting the user did not confirm unless the user asked for that change or
  reset.

## Verify

After an interview:

1. Apply the answers with `config.ts`; edit Handoffs rows directly only when
   the user chose custom rows.
2. Check every skill named in the Handoffs table is installed and report any
   missing skill.
3. Run `bun <pm-lint skill>/scripts/lint.ts check <PM root>/config.md --root .
   --no-export`. Without Bun, check each written value against the table
   above.
4. `pm-init` includes `config.md` in its initial commit. `pm-setup` reports
   the changed keys and leaves the change for the next PM commit
   (`<pm-setup skill>/references/commit.md`: Committing PM state).
