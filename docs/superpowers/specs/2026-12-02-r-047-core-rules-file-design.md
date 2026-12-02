# R-047 Core rules file and a 15 KB managed section

- Item: R-047 Core rules file and a 15 KB managed section (M6 Lean agent context, serves V2)
- Brief: `planning/briefs/2026-11-22-agent-context-tidy.md` (slice 3 of 5)
- Branch: `feat/r-047-core-rules-file-and-a-15-kb-managed-section`
- ADRs: follows ADR-020 Managed section points to pm-setup reference files (accepted), ADR-008 Context cost is estimated as characters / 4 (accepted), and ADR-021 Repository instructions live in the contributing wiki (accepted); writes ADR-022 PM skills read a core rules file once per session (proposed)
- Rules: a rules change that stays on rules 21, because `main` is the unreleased `21.0.0-pre.N` line (`just bump prerelease`)

## Intent

Every agent session loads the managed section, whether or not it does PM
work. After R-046 it is 38,188 characters. The brief's target is 15 KB:
the section keeps only what must hold in every session (the skill table,
the Non-interruption rules, Read before deciding, and the pointer index),
and every other shared rule moves to one core `rules.md` that each PM skill
reads once per session. The brief records the problem, the alternatives,
the challenges, and the ramifications.

The item also fixes a bug found in the M3 rehearsal
(`planning/research/2026-11-27-m3-rehearsal.md`, Probe V3b): typing
`/pm-shape` during a workflow, rule 4 says to ask when to run it, while the
`pm-shape` Guard and rule 5 say to park the idea.

## Goals

- `skills/pm-setup/references/AGENTS-section.md`, start marker to end
  marker with line endings as LF, is at most 15,000 characters, with at
  least 2,000 characters of headroom (13,000 or less) when this item
  closes. The trim targets below are ceilings; trim harder when needed to
  reach 13,000 (my call after the builder check: the index and the new
  heading cost about 800 characters the first estimate did not count).
- The section holds: the start marker, the `## Project management layer`
  intro and skill table, `## Rule files`, a `## Read before deciding`
  section, `## Non-interruption rules (mandatory)` (trimmed, below), and
  the end marker. Nothing else.
- `skills/pm-setup/references/rules.md` holds every other shared rule, and
  each PM skill reads it once per session.
- `just validate` fails above 15,000 characters.
- `pm-help` diagnose reports a missing reference file.
- Rule 4 names the `pm-shape` exception: rule 5 wins and the idea is
  parked.

## Non-goals

- Rewording the moved rules. They move verbatim, except for repointed
  cross-references. The only rewording is the Non-interruption trim and
  the rule 4 fix.
- Trimming `SKILL.md` files (R-049 Trim the largest SKILL.md files).
- Re-running the guard rehearsal (R-062 Re-rehearse the guards after the
  context cut).

## Anti-goals

- A rule an agent can no longer find. Every moved heading and definition
  is named in the `## Rule files` index, and `scripts/rule-files.ts` rejects old
  citations (ADR-020).
- A Non-interruption behaviour that changes. The trim moves detail; it does
  not change what may run mid-workflow. The one behaviour change is the
  rule 4 fix.
- A section that is at the limit on the day it ships, so that the next
  rules change fails `just validate`.

## Approaches

1. **One core `rules.md` (chosen, brief 2026-11-24).** Every PM skill
   reads it once per session. One extra read for a PM session; sessions
   with no PM work save about 6,300 tokens more.
2. **One file per topic** (`challenge.md`, `asking.md`, ...). Smaller
   reads, but most skills cite four or five of them, so a PM session reads
   more files. Rejected in the brief.

Headroom (user 2026-12-02). The parts that must stay add up to about
14,750 characters, which leaves about 250 characters. Options:

1. **Trim the Non-interruption rules (chosen).** Each rule keeps its core
   sentence; detail that only one skill or one mechanism needs moves to
   `rules.md` or `git.md`. Frees about 2,800 characters. Risk: assumption
   A7 (an agent follows a rule read from a reference file).
2. Drop the skill table's `When it may run` column (1,345 characters).
   Rejected: the column is the at-a-glance gate for each skill.
3. Move verbatim with no trim. Rejected: the next rules change fails
   validate.

Rule 4 (user 2026-12-02): **park wins.** Rule 4 names `pm-shape` as an
exception that parks the idea (rule 5). The alternative, changing the
`pm-shape` Guard to ask the rule 4 question, interrupts more often and
needs rule 5 reworded.

## What moves where

Counts are from `AGENTS-section.md` at `4da9542`.

| From the section | To | Approx. chars |
| --- | --- | --- |
| `## Shared definitions`, every entry except **Read before deciding** | `rules.md` `## Shared definitions` | 9,900 |
| `## Roadmap order and edits (mandatory)` | `rules.md` | 2,985 |
| `## Bounded operations (mandatory)` | `rules.md` | 627 |
| `## Challenge protocol (mandatory)` | `rules.md` | 2,133 |
| `## Persistence (mandatory)` | `rules.md` | 1,196 |
| `## Context budget (mandatory)` | `rules.md` | 1,705 |
| `## Asking the user (mandatory)` | `rules.md` | 2,808 |
| `## Communication contract (all pm-* output)` | `rules.md` | 2,144 |
| Non-interruption detail (below) | `rules.md` `## Mid-workflow detail` and `git.md` | about 2,800 |

`rules.md` keeps its header line and its current `## Quick capture` and
`## Reference legend`. Order: Shared definitions, Roadmap order and edits,
Bounded operations, Challenge protocol, Persistence, Context budget, Asking
the user, Communication contract, Mid-workflow detail, Quick capture,
Reference legend. Its first lines say: read this file once per session,
before the first PM skill step; the section's Non-interruption rules
override anything here.

The **Rules** definition stays in the section, as one reworded sentence
in the intro: "The rules" means this section and the files in `## Rule
files`. It is the one moved-text exception to verbatim (my call: moved
verbatim, "this section" would be false). Bare "the rules" mentions in
skills are not repointed; `(rules: <Term>)` citations of moved terms are.

**Read before deciding** becomes its own section in the managed section,
`## Read before deciding (mandatory)`, verbatim (206 characters). It is
the one rule a non-PM session (a design or build step) needs.

## The Non-interruption trim

Each rule keeps its number and its bold first sentence, so every
`Non-interruption rule N` citation still resolves. Targets:

| Rule | Now | Keeps in the section | Moves |
| --- | --- | --- | --- |
| 1, 2, 5, 7, 8 | as is | verbatim | nothing |
| 3 | 2,264 | The permitted writes (`pm-park` and `pm-risk` capture, `pm-adr` `new`, `supersede`, `accept`, `pm-checkpoint` `push` and `pop`), each replying in one line before the step resumes, with no discussion; the read-only views run only when the user asks and change nothing; the list of PM write exceptions by rule number. About 1,100. | What each capture writes and replies, Quick capture in the background, between tool calls, `Discuss: yes`, `Reviewed: never`, `pm-adr` never commits, and the full list of read-only modes, to `rules.md` `## Mid-workflow detail` |
| 4 | 365 | Plus the fix, about 440: `If the user names another PM skill mid-workflow`, other than one rule 2 or 3 allows, do not run it; `pm-shape` parks the idea instead (rule 5). Then the question as today. | nothing |
| 6 | 1,743 | Write only inside the PM root, in the main worktree except a Completion record; the never-list; read-only git is always allowed. About 900. | The `pm-setup` exceptions to `rules.md` `## Mid-workflow detail`; the list of state-changing git commands each skill and PM sync may run, to `git.md` under a new term **PM git commands** |
| 9 | 808 | Build modes write the Docs site, are code, run only in `execute` of the active docs-site item, never write the PM root, and never commit; `plan` and `check` follow rules 2 to 6. About 400. | The four files, the `justfile` group, the AppHost edit, and `bun add`, to `rules.md` `## Mid-workflow detail` |
| 10 | 628 | `push` suspends and `pop` restores one operation, each in one line; neither corrects work or captures ideas. About 350. | The rest, to `rules.md` `## Mid-workflow detail` |

`## Mid-workflow detail` keeps one sub-list per rule number, headed `Rule
3`, `Rule 6`, `Rule 9`, `Rule 10`, so a reader can match it to the rule.
Each trimmed rule ends with `Detail: <pm-setup skill>/references/rules.md:
Mid-workflow detail.` (or `git.md: PM git commands` for rule 6's list).

`pm-shape`'s Guard is unchanged: it already parks.

## The pointer index

The `## Rule files` table gains the moved terms. The `rules.md` row lists
`Shared definitions` (one entry for all its terms; my call after the
builder check: single-word terms such as `Limits`, `Owner`, `RAG`, and
`Revision` would make `scripts/rule-files.ts` flag ordinary sentences, and
`(Shared definitions: <Term>)` citations are still caught through the
`Shared definitions` entry), `Roadmap order and edits`,
`Bounded operations`, `Challenge protocol`, `Persistence`, `Context
budget`, `Asking the user`, `Communication contract`, `Mid-workflow
detail`, `Quick capture`, and `Reference legend`. The `git.md` row adds
`PM git commands`. The intro line changes to: every PM skill reads
`rules.md` once per session; read another file when a step cites it.

## Skill opening lines

Every `skills/pm-*/SKILL.md` opening line (`Follow the Non-interruption
rules, Shared definitions, ... in the pm-skills section of the agent
instructions file`) becomes:

```markdown
Read `<pm-setup skill>/references/rules.md` once per session, before the
first step, and follow its <the sections this skill follows today>, and
the Non-interruption rules in the pm-skills section of the agent
instructions file (`AGENTS.md` or `CLAUDE.md`).
```

The skill keeps naming the sections it follows today; only the location
changes.

**Quick writes read named sections only (user 2026-12-02).** `pm-park` and
`pm-risk` in capture mode, `pm-adr` `new`, `supersede`, and `accept`,
`pm-checkpoint` `stage`, `push`, and `pop`, and `pm-help` explain mode do
not read the whole file. Their opening line (or the mode's first step)
says: read only the `rules.md` sections this mode cites, by heading (for
example `## Quick capture` and `## Shared definitions`), unless the session
has already read the whole file. The Quick capture handoff to a background
subagent names those headings. Every other mode reads the whole file once
per session. The item's `Done when` ("each PM skill reads it once per
session") holds with this exception, recorded in ADR-022. A session that has already read `rules.md` does not read it
again. Every other explicit citation of a moved term (`(rules: Challenge
protocol)`, `(Shared definitions: Claimable)`, and the other forms R-046
listed) changes to `(<pm-setup skill>/references/rules.md: <Term>)`, which
`rule-files.ts` enforces. `(rules: Non-interruption rule N)`, `(rules:
Read before deciding)`, and in-line bold uses stay.

## Validation (`scripts/validate.ts`)

- **Cap:** fail with `AGENTS-section.md: <n> characters, over the 15,000
  limit (ADR-022)` when the section, CRLF normalised to LF, is over 15,000.
  The limit is one named constant.
- **Kept parts:** fail when the section lacks `## Read before deciding`,
  `## Non-interruption rules`, or `## Rule files`, or still holds a heading
  that moved (`Shared definitions`, `Roadmap order and edits`, `Challenge
  protocol`, `Asking the user`, `Communication contract`, `Persistence`,
  `Context budget`, `Bounded operations`).
- **Moved pins:** the existing pins on the section's text (for example
  **Every plan handoff**) read `rules.md` instead.
- Tests sit next to `scripts/rule-files.test.ts`, with a fixture for the
  cap and one for a moved heading left in the section.

## `pm-help` diagnose

A new check after check 3 (skills installed), renumbering the rest:

| Check | Finding if it fails | Fix |
| --- | --- | --- |
| Every file named in the `## Rule files` table of the installed section exists in the installed `pm-setup`'s `references/` | `Reference file missing: <file>` (one per file) | `npx skills update`, then `pm-setup` |

When the agent file has no section (check 1 failed), the check is skipped.
`pm-help`'s guide text that says where the rules live is updated.

## Upgrade note and docs

- `upgrade.md`: a `Version 21 also` paragraph: the shared rules moved to
  `rules.md`, every PM skill reads it once per session, the section is
  capped at 15,000 characters, and rule 4 now parks `/pm-shape` typed
  mid-workflow.
- `docs/wiki/contributing/Architecture.md` and `Conventions.md` lines that
  say the shared rules live in the managed section name `rules.md`.
- Reinstall the section into this repository's `AGENTS.md` (validate keeps
  them equal).
- `just bump prerelease`.

## The report

`followReferences` already counts `rules.md` for every non-`always`
session, through the agent file and the skills, once per session. Record
the after-table in a new `planning/research/` report next to the R-046
one, with the `always` line and the `claim` and `checkpoint` lines (R-049's
Done when compares against them).

## Constraints

- Moved text is verbatim, apart from repointed citations and the
  Non-interruption detail split. A reviewer can diff it.
- `just lint-check`, `just validate`, and `just test` pass.
- `pm-lint` is unaffected: it reads PM files, not the section.

## Docs site

Nothing. No PM state, format, or export field changes.

## Ramifications

- A consumer's section shrinks on the next `pm-setup`; `rules.md` arrives
  with the skills.
- Every PM skill run in a fresh session reads about 26,000 characters
  (`rules.md`) that the section held before. A PM session costs about the
  same; a session with no PM work saves about 6,300 more tokens.
- Workflow skills (design, plan, execute) no longer see the Challenge
  protocol, Asking the user, or the Communication contract unless a PM
  skill ran first in the session. They never applied to them; Read before
  deciding, which does, stays.

## Left to the builder

- The exact trimmed wording of rules 3, 4, 6, 9, and 10, within the
  targets, keeping every rule number and bold first sentence.
- The order of the edits, and whether the opening-line rewrite is
  scripted.
- The research report's file name.
