# R-046 Upgrade, format, and git rules move to references

- Item: R-046 Upgrade, format, and git rules move to references (M6 Lean agent context, serves V2)
- Brief: `planning/briefs/2026-11-22-agent-context-tidy.md` (slice 2 of 5)
- Branch: `feat/r-046-upgrade-format-and-git-rules-move-to-references`
- ADRs: follows ADR-008 Context cost is estimated as characters / 4 (accepted); writes ADR-020 Managed section points to pm-setup reference files (proposed)
- Rules: a rules change that stays on rules 21, because `main` is the unreleased `21.0.0-pre.N` line (`just bump prerelease`)

## Intent

Every agent session loads the managed section in `AGENTS.md`, whether or
not it does PM work. The section is now 75,939 characters (about 19,000
tokens), and it gains a paragraph with every rules version. This item is
the first real cut. It moves the material that only some skills need, and
only at some steps, into files in `skills/pm-setup/references/` that those
skills read when they reach the step. The brief records the problem, the
alternatives, the challenges, and the ramifications.

## Goals

- The R-043 report's `always` line is at most 15,211 estimated tokens: the
  2026-11-24 baseline of 21,711, minus 6,500. The section has grown since
  that baseline, so measured against today (about 23,500) the cut is about
  8,300 tokens.
- The managed section holds no `Version N` paragraphs, no file-format
  blocks, and none of the bodies of Committing PM state, Completion rides
  the branch, Feature branches, PM sync, Pull latest, or PM base.
- The moved text lives in `upgrade.md`, `formats.md`, `git.md`, and
  `rules.md` in `skills/pm-setup/references/`. Every `SKILL.md` that cites
  a moved rule names its file.
- `just validate` fails when a cited reference file is missing, or when a
  `SKILL.md` cites a moved rule without its file.

## Non-goals

- Reaching 15 KB: that is R-047 Core rules file and a 15 KB managed
  section. This item only starts `rules.md`.
- Rewording rules. The text moves verbatim, except that cross-references
  are repointed. Behaviour does not change.
- Trimming `SKILL.md` files (R-049 Trim the largest SKILL.md files) or the
  repository's own top part of `AGENTS.md` (R-048 Repository AGENTS.md top
  part into dedicated files), except repointing its lines that name moved
  rules.

## Anti-goals

- A rule that an agent can no longer find. Every moved term is named in
  the section's pointer index, and every citation names its file.
- A hidden cost. The report counts the reference files each session now
  reads, so a drop in `always` is not offset by an uncounted rise in
  `resume`, `claim`, or `checkpoint`.

## Approaches

1. **One pointer index (chosen, user 2026-12-01).** The section keeps one
   short table, with one row per reference file and the terms that file
   holds. A skill cites `<pm-setup skill>/references/git.md: Committing PM
   state`. This is the cheapest option, and R-047's pointer index reuses
   it.
2. **One stub per term.** Each moved term keeps a line in Shared
   definitions (`**PM sync:** see git.md.`). A term stays findable where it
   is today, but about 30 stubs cost about 1,500 characters and use up the
   margin.
3. **No pointers in the section.** Only skills cite the files. This is the
   smallest, but `AGENTS.md` alone no longer shows that the rules exist,
   which breaks the brief's answer of a guard plus a pointer.

Budget (user 2026-12-01): the named blocks alone save about 8,650 tokens
before the pointer lines, which is too close to the required cut of about
8,300. Quick capture and Reference legend therefore move as well, into
`rules.md`.

## What moves where

The character counts are from `skills/pm-setup/references/AGENTS-section.md`
at `e6a0fe0`.

| File | Takes, verbatim | Approx. chars |
| --- | --- | --- |
| `upgrade.md` | `## Upgrading before work resumes` whole: steps 1 to 7, the paragraph after them, and every `Version N` note. Shared definitions **Rules version**, **Skills version**, and **Legacy version**. | 13,700 |
| `formats.md` | Shared definitions **Inbox file**, **Brief**, **Stack file**, **Pause file**, **Bug**, **Risk register** (with the risk block), **ADR** (with its block), **Engineering file** (with its blocks) | 6,800 |
| `git.md` | Shared definitions **Main worktree**, **PM branch**, **Remote**, **Item branch**, **Pull latest**, **PM sync**, **PM base**, **Pending pull request**, **Claimed on a branch**, **Uncommitted PM state**, **Merged-unclosed**, and **Drift**. `## Feature branches` whole, and `## Committing PM state` whole, including `### Completion rides the branch`. | 16,300 |
| `rules.md` | Shared definitions **Quick capture** and **Reference legend** | 2,200 |

These stay in the section: the skill table, every other Shared
definition (the ID rules, Decisions folder, Decision split, RAG, Named
reference, Export file, PM file format, and the rest), Roadmap order,
Non-interruption, Bounded operations, Challenge protocol, Persistence,
Context budget, Asking the user, and Communication contract. R-047 moves
most of them.

Each reference file starts with a level-1 heading, then one line saying
that it is part of the pm-skills rules (installed with `pm-setup`, version
of record `Rules version`), then the moved text under its original
headings. A moved `## X (mandatory)` heading keeps `(mandatory)`.

## The pointer index

A new `## Rule files` section goes right after the skill table:

```markdown
## Rule files

These rules live in `pm-setup`'s `references/` folder (`<pm-setup skill>`
is its installed folder; locations: `pm-setup` step 2, item 4). Read a
file when a step cites it. A missing file is a broken install: run
`pm-setup`.

| File | Holds |
| --- | --- |
| `upgrade.md` | Upgrading before work resumes, version notes, Rules version, Skills version, Legacy version |
| `formats.md` | Inbox file, Brief, Stack file, Pause file, Bug, Risk register, ADR, Engineering file |
| `git.md` | Committing PM state, Completion rides the branch, Feature branches, Main worktree, PM branch, Remote, Item branch, Pull latest, PM sync, PM base, Pending pull request, Claimed on a branch, Uncommitted PM state, Merged-unclosed, Drift |
| `rules.md` | Quick capture, Reference legend |
```

The index is the single source of the term-to-file map that `scripts/validate.ts` reads.

## Citations

- **Citation form:** `(<pm-setup skill>/references/<file>: <Term>)`.
  Every *explicit* citation of a moved term changes to the new form, in
  every `skills/*/SKILL.md` (about 21 files for Committing PM state alone).
  An explicit citation is a parenthesised pointer to the rules, in any of
  the forms in use today: `(rules: <Term>)`, `(rules: **<Term>**)`,
  `(Shared definitions: <Term>)`, `**<Term>** (Shared definitions)`,
  `(<Term>, step N)`, and `(rules: <Term>, rule N)`.
- **In-line uses stay (user 2026-12-01).** A bold use in running text
  ("run **Pull latest**", "from the **PM base**") and a placeholder in a
  command (`<PM base>`) are unchanged. The `## Rule files` index tells the
  agent which file defines the term.
- **Citations inside the section:** they change to the same form. For
  example, Non-interruption rule 6's "see **Committing PM state**",
  Claimable, Completion record, and Persistence's reference to the Pause
  file.
- **Citations between reference files:** they cite the term with
  `(<file>: <Term>)`, or `(rules: <Term>)` for a term that stays in the
  section.
- **The repository's top part of `AGENTS.md`:** every pointer into the
  moved text is repointed. "Add a `Version N` line to the upgrade notes in
  the managed section" names `skills/pm-setup/references/upgrade.md`.
  "As defined by *Committing PM state* in the managed section" and "only
  as *Feature branches* in the managed section allows" name `git.md`. "file
  formats … live in the managed section" names `formats.md`.
- **No new behaviour.** `pm-resume`, `pm-rejoin`, and `pm-next` cite
  `upgrade.md` for the upgrade check they already run. `pm-setup` and
  `pm-help` change only the path they cite. Neither starts printing notes
  or reading the compare table.

## Validation (`scripts/validate.ts`)

A new check:

1. Parse the `## Rule files` table in `AGENTS-section.md` into a map from
   term to file. Fail when the table is missing, or when a listed file is
   missing from `skills/pm-setup/references/`.
2. For every `skills/*/SKILL.md`, `AGENTS-section.md`, and the reference
   files, find each `<pm-setup skill>/references/<name>.md`. Fail when that
   file does not exist: `<file>:<line>: cites references/<name>.md, which
   is missing`.
3. Fail when any of those files cites a moved term in any old explicit
   form listed under Citations:
   `<file>:<line>: <Term> moved to references/<file>; cite it there`.
   In-line bold uses are not checked.
4. Fail when the section still holds a line that starts with `Version \d+`,
   or a heading named `Committing PM state`, `Completion rides the branch`,
   `Feature branches`, or `Upgrading before work resumes`.

Tests: the builder adds them where the repository's other validate
behaviour is tested. There is no `scripts/validate.test.ts` today, so the
builder either creates one with fixtures for each of the four failures or
puts the check in a module that a test can import. That choice is left to
the builder.

## The report (`skills/pm-help/references/sessions.json`)

No new field (my call, after the builder check). Every session except
`always` already runs `followReferences` (`skills/pm-help/scripts/sources.ts`),
which counts each `<x skill>/references/<name>.md` cited in the agent file
and the skills, and the files those cite. Once the section cites the four
files, every non-`always` session counts all four through `AGENTS.md`. That
overstates the cost rather than hiding it, which meets the anti-goal.

One fix: the **Skills version** definition, which moves into `upgrade.md`,
mentions `references/AGENTS-section.md`. Inside `pm-setup`'s folder that
resolves to the section itself and would count it a second time.
`followReferences` skips `AGENTS-section.md`, with a test. Record the
after-table in a new `planning/research/` report next to the baseline (the
builder names it), with `always` at most 15,211.

## Constraints

- The moved text is verbatim. A reviewer can diff it: the removed lines of
  the section equal the added lines of the four files, apart from
  repointed citations and the file headers.
- `scripts/validate.ts` keeps the section installed at the end of this
  repository's `AGENTS.md` equal to the reference. Reinstall it after the
  edit, as AGENTS.md describes.
- `skills/pm-setup/references/pm-init/templates/config.md` and the version checks are
  unchanged: rules 21, with `package.json` moved forward by
  `just bump prerelease`.
- `just lint-check`, `just validate`, and `just test` pass. The new files
  pass markdownlint.
- `pm-lint` is unaffected: its rules read PM files, not the section.
  Confirm this with `just test`.

## Docs site

Nothing. No PM state, file format, setting, or record a user browses
changes. The reference files are skill text, not export data, so
`planning.json` and `schemaVersion` are unchanged.

## Ramifications

- Consumers get the smaller section on their next `pm-setup`. The moved
  text arrives with the skills, because the `skills` CLI copies the whole
  `pm-setup` folder.
- A copied install (`just setup-skills --cli`) that predates this release
  has no reference files. The pointer index tells the agent to run
  `pm-setup`. `pm-help` diagnose reporting a missing file is part of R-047.
- Every PM commit now reads `git.md` (about 4,000 tokens) instead of
  having it already loaded. A session that commits pays about the same as
  before, and a session that never commits saves it.

## Left to the builder

- The order of the edits, and whether the term map is parsed with
  `skills/pm-docs/references/pm-lint/scripts/markdown.ts` or a local regex.
- The wording of each reference file's one-line header.
- Whether `pm-park` and `pm-risk` cite `rules.md` for Quick capture at the
  top of the mode or at the step. Either is fine if validate passes.
