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
  `allDefault`, and `repairKeys` (only unresolved settings).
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

Read current values with `config.ts show`. Reuse explicit user requirements
and stored valid settings. The settings table is the single question catalog;
follow workflow.md for presenting unresolved choices.

- **Initialise:** present the default configuration as one concise summary,
  including automatic PM commits and manual landing, plus any values already
  supplied by the user. Ask once to adopt it or customise selected settings.
  Ask only about the selected deviations. Apply confirmed values together.
- **Upgrade/repair:** ask only about `repairKeys` from `show`. Offer the defaults for those keys together.
  Keep all valid values unchanged; an unrelated repair is not a configure
  request. Do not run an interview when the configuration is complete.
- **Configure:** apply explicitly named settings directly. Otherwise show
  current values and ask which settings to change, then ask only for
  unresolved values in that selection. Custom Handoffs retain their rows
  unless explicitly changed.
- **Reset:** apply only the requested reset keys; an explicit reset-all
  authorises `reset-all`. No repeated confirmation.
- For missing or invalid settings, disclose the proposed values and ask
  unless already authorised. Preserve existing values outside the scope.
  A change granting external actions, including automatic landing, requires
  explicit authority; never infer it from a repair.

## Verify

After an interview:

1. Apply the answers with `config.ts`; edit Handoffs rows directly only when
   the user chose custom rows.
2. Check every skill named in the Handoffs table is installed and report any
   missing skill.
3. Run `bun <pm-docs skill>/references/pm-lint/scripts/lint.ts check <PM root>/config.md --root .
   --no-export`. Without Bun, check each written value against the table
   above.
4. `pm-init` includes `config.md` in its initial commit. `pm-setup` reports
   the changed keys and leaves the change for the next PM commit
   (`<pm-setup skill>/references/commit.md`: Committing PM state).
