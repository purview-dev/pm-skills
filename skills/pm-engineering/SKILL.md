---
name: pm-engineering
description: Use when the user asks to show, add, change, remove, or import the project's technology or engineering principles ("we use zod", "record the principle that ...", "bump Bun to 1.3", "we dropped Jest", "show the engineering file", "what are our principles?", "import the engineering from ../api"). Shows or edits one technology or principle in ENGINEERING.md, each citing its Source and pointing to the ADR that holds its reason, or imports chosen entries and their ADRs from another pm-skills repository.
---

# pm-engineering

The engineering file. Show, add, change, or remove one technology or one
principle in `<PM root>/ENGINEERING.md`. The file records what is in use
and what work must follow; the reason beyond one line lives in the ADR an
entry's `Decision` names.

Read `<pm-setup skill>/references/rules.md` and `<pm-setup skill>/references/workflow.md` once per session, before the
first step, and follow its Shared definitions and
`<pm-setup skill>/references/definitions.md` (Principle IDs, Decision
split), Challenge protocol, Persistence, Asking the user, and Communication
contract; follow the Non-interruption rules in the pm-skills section of the
agent instructions file (`AGENTS.md` or `CLAUDE.md`), and
`<pm-setup skill>/references/formats.md` (Engineering file, ADR) and
`<pm-setup skill>/references/commit.md` (Committing PM state). PM root is its
`PM state directory` setting (default `planning/`).

## Modes

| Mode | When | Effect |
| --- | --- | --- |
| `view [technology \| principles \| <name or EP-NNN>]` | "show the engineering file", "what do we use", "show EP-002" | Read-only: render the file, one section, or one entry |
| `add technology <name>` | "we use zod", "record Bun", "adopted Astro" | Write one technology block, asking for the missing fields; challenged first |
| `add principle <title>` | "record the principle that ...", "rule: scripts are TypeScript" | Write one principle block with a new EP ID, asking for the missing fields; challenged first |
| `change <name or EP-NNN> <field> <value>` | "bump Bun to 1.3", "EP-002 applies to src/**" | Change the named fields of one entry |
| `remove <name or EP-NNN> <reason>` | "we dropped Jest", "remove EP-003" | Delete one entry; log it under `## Removed` |
| `import <path>` | "import the engineering from ../api", "copy our principles from ../web" | Copy chosen technology, principles, and their ADRs from another pm-skills repository |

If the request fits no mode, ask one choice question with the 2 or 3 most
likely modes as options.

## Guard

- If `<PM root>/` does not exist, reply `No <PM root> folder. Run pm-init.`
  Stop.
- Write in the main worktree, not the current feature worktree. The one
  exception is `pm-checkpoint` (`done`), which applies the `add
  technology` write steps in the worktree that holds the item's branch,
  as part of the Completion record (ADR-014).
- If `<PM root>/ENGINEERING.md` is missing, create it from `pm-init`'s
  `templates/ENGINEERING.md` before the first write. `view` writes nothing
  and shows an empty file instead.
- **During an active workflow** (Non-interruption rule 1), only `view` runs,
  and only when the user asks for it. `add`, `change`, `remove`, and
  `import` apply Non-interruption rule 4 and stop. A library chosen during design is
  recorded with `pm-adr new`; it reaches this file after the workflow.
  `pm-checkpoint` (`done`) applies the `add technology` write steps for a
  Purview package found in a manifest (ADR-014), as `pm-adr` names
  `accept`.
- If a named entry is not in the file, reply `<name or EP-NNN> not found.`
  and list the technology names and the principles as `EP-NNN <title>`.
  Stop.
- Never record a value read from a config or env file: names and versions
  only.
- **import:** `<path>` must be a directory other than this repository's
  root. Its PM root is the `PM state directory` in its `AGENTS.md` or
  `CLAUDE.md`, else `planning/`. When `<path>/<its PM root>ENGINEERING.md`
  is missing, reply `<path> has no <its PM root>ENGINEERING.md; import
  needs a repository that uses pm-engineering.` and stop. Read only that
  `ENGINEERING.md` and the ADR files step 7 needs from its decisions
  folder.
- Never edit any other PM file, ADRs, or code. `import` writes ADRs only
  through `pm-adr` `import` with a file list, including the
  `superseded by` change to a reused local ADR (step 7.8), so `pm-adr`
  stays the only ADR writer (ADR-001, ADR-018).

## Steps

Whenever a question or reply names a principle, show `EP-NNN <title>`; an
ADR, `ADR-NNN <title> (<status>)`. Add `Explain <ID>` to the question
(Asking the user).

1. **Decision check** (`add`, `change` of `Decision`): the ADR must exist in
   the decisions folder. When its `Status` is `superseded by ADR-MMM`,
   follow `superseded by` from ADR to ADR until one that is not
   superseded. Refuse when an ID repeats (`ADR-NNN: the superseded by
   chain loops at ADR-KKK.`) or a link has no file (`ADR-KKK has no file
   in <PM root>/decisions/.`). When the last ADR is accepted or proposed,
   ask one choice question: `ADR-NNN <title> (<status>) is superseded; the
   current decision is ADR-MMM <title> (<status>). Use it instead?` with
   `Use ADR-MMM (recommended)` and `Set Decision: none`. A `deprecated`
   ADR, given or at the end of the chain, offers `Set Decision: none` and
   `Record a new ADR with pm-adr new` (then stop). An unknown ID is
   refused: `ADR-NNN has no file in <PM root>/decisions/.`
2. **add technology:** search `## Technology` for the name, ignoring case;
   on a match, ask `<Name> is already recorded. Change it instead?` with
   `Change <Name> (recommended)` and `Cancel`. Apply the Challenge protocol
   checks 1 (the evidence it is in use: a manifest, lockfile, or the
   user's words), 2 (fit with the accepted ADRs and `Out of scope` in
   `VISION.md`), and 5 (what adopting it costs). Ask for each missing
   field with the question tool, up to 4 at once, drafting values from the
   repository: `Kind`, `Version` (from the manifest or lockfile),
   `Reason`, and `Decision` (the accepted ADR that names it, or `none`).
   `Source` is the file and heading the evidence came from, or
   `user (<today>)`; `Added` is today. Run step 1, then insert the block
   in alphabetical order.
3. **add principle:** search `## Principles` for a principle with the same
   rule, and the accepted ADRs for one it contradicts; ask a choice
   question for either. Apply the Challenge protocol checks 1, 2, and 5.
   Ask for each missing field, drafting values: `Rule` (one or two
   sentences), `Applies to` (globs from the repository layout, or `all`),
   `Check` (a backticked command that fails when the rule is broken, or
   `review` when it needs judgment), and `Decision`. Title at most 8
   words. Give it a new ID (`<pm-setup skill>/references/definitions.md`: Principle IDs), run step 1,
   and append the block at the end of `## Principles`.
4. **change:** show one change line, for example `EP-002 Applies to: all
   -> src/**` or `Bun Version: 1.2 -> 1.3`, and ask one choice question:
   `Apply this change?` with `Apply it (recommended)` and `Cancel`. A
   rename is `remove` then `add`. A changed `Decision` runs step 1. Write
   only the named fields; keep `Added`.
5. **remove:** ask one choice question: `Remove <Name | EP-NNN title>?
   Removed entries keep only one line.` with `Remove it (recommended)` and
   `Cancel`. On remove, delete the block and add
   `- <date> <Name | EP-NNN title>. Reason: <reason>.` at the top of
   `## Removed`. A removed EP ID is never reused.
6. **view:** read `ENGINEERING.md` and the ADR titles its `Decision` fields
   name, and write nothing. Show the output (view).
7. **import** (ADR-018). `<repo name>` is the last folder name of
   `<path>`.
   1. **Check this file's format.** When `<PM root>/ENGINEERING.md`
      exists and Bun is installed, run
      `bun <pm-lint skill>/scripts/lint.ts check <PM root>/ENGINEERING.md
      --root "<main worktree>"`. When an `engineering/*` error is one
      `pm-lint fix` cannot fix (rules.md, Fix column `no`), stop and list
      the findings, with `pm-engineering change` as the fix; content is
      never guessed. Layout findings are fixed in step 8, after the
      confirmation, so `Cancel` leaves the file untouched.
   2. **Read the source.** Parse every `### <Name>` under `## Technology`
      and `### EP-NNN <Title>` under `## Principles`; ignore `## Removed`.
      A field missing from a source entry goes into the fit questions.
   3. **Choose entries.** A source technology is **skipped** when its name
      matches one here, ignoring case; a principle is skipped when its
      `Rule` matches one here, ignoring case and whitespace, or its title
      does. Either is also skipped when an entry here has a `Source` that
      names the same source file and entry (an earlier import, whose text
      the ID map may have changed). A skipped entry keeps this repository's content, and its
      source ADRs are not imported. Print the source entries as a table
      (`<Name>` or `EP-NNN <title>`, `Decision`, skipped or not), in
      source file order. When every entry is skipped, reply `Nothing to
      import from <repo name>: all <n> entries are already here.` and
      stop. Otherwise `<n>` is the number not skipped; ask one choice
      question: `Import <n> entries from <repo name>?` with
      `Import all <n> (recommended)`, `Choose entries`, and `Cancel`; when
      `<n>` is 1, ask `Import <entry> from <repo name>?` with `Import it
      (recommended)` and `Cancel` instead. When the user chooses no entry,
      reply `Nothing chosen; nothing written.` and stop. On
      `Choose entries`, offer the entries not skipped, in table order, as
      multi-select questions of 2 to 4 entries each (the question tool
      takes 2 to 4 options), up to 4 questions per prompt, until every one
      has been offered: split the entries into the fewest questions of at
      most 4, then move entries forward so no question has 1 (5 entries
      are 3 and 2). The options are the entries themselves; these
      questions add no `Explain <ID>` escape, because the table above
      shows every entry.
   4. **Fit questions.** For each chosen entry, ask only about the fields
      that may not fit here, up to 4 per prompt, drafting values. Name the
      entry and the reason in the question:
      - `Applies to`: a glob that matches no path in this repository. Ask
        `<entry>: Applies to <glob> matches no path here. Keep it?` with
        `Keep <glob> (recommended)` (it applies when such files are
        added), a glob drafted from this layout when one fits, and
        `Applies to: all`.
      - `Check`: a command whose program is not installed (`command -v`,
        or `Get-Command` in PowerShell), or whose `just` recipe or package
        script is missing here. Ask `<entry>: Check <command> cannot run
        here (<reason>). Which check?` with `Check: review (recommended)`
        (a kept command fails `pm-checkpoint` `done`), a drafted command
        when this repository has one that fits, and `Keep the command`.
      - A missing required field: ask for it with a value drafted from
        the entry's other fields, marked recommended.
   5. **Collect the ADRs.** For each chosen entry, take its `Decision` ADR
      and every `ADR-NNN` its `Reason` or `Rule` names. Walk each one's
      whole chain in the source: `Supersedes` back to the first ADR and
      `superseded by` forward to the current one, adding each to the list,
      so every link an imported ADR carries has both ends. Stop with the
      source finding when a chain loops or a link has no file. The
      Decision check (step 1) runs against the source chain: a `Decision`
      superseded in the source maps to the chain's current ADR, and one
      whose chain ends `deprecated` is written `Decision: none`, with its
      ADRs still imported. Remove from the list each ADR already here: a
      local ADR whose `Source` resolves to the same absolute file as the
      source ADR (resolve both, so `../api` and `P:/code/api` match); it
      maps to that local ID. When an imported ADR supersedes such a
      reused local ADR, the local one is a **reused ADR to supersede**: it
      gets `Status: superseded by <new ID>` through `pm-adr` in step 8.
      When it is not `proposed` or `accepted`, stop now, before the
      confirmation: `ADR-NNN <title> is <status>; source <ID> supersedes
      it.` Every entry here whose `Decision` names a reused ADR to
      supersede gets its `Decision` changed to the new ID in step 8, so
      `ENGINEERING.md` stays in sync with its ADRs (`engineering/decision-current`).
   6. **Build the ID map.** New ADR IDs (`<pm-setup skill>/references/definitions.md`: ADR IDs) in
      the source's numeric order, and new EP IDs (Principle IDs) in the
      source's order. A skipped principle matched by its `Source` maps to
      that local EP ID. Every other ID a copied text names, including
      `R-NNN`, `RK-NNN`, and any other skipped principle's `EP-NNN`, maps
      to `<repo name> <ID>`. Copied text is each entry's title and fields
      and each ADR's title, header, and body. Apply the map in one pass: each mention is
      looked up in the original text, and a rewritten ID is never
      rewritten again (source ADR-003 -> ADR-002 and ADR-002 -> ADR-001
      never turn a mention of ADR-003 into ADR-001).
   7. **Confirm.** Print the entries to write, the skipped entries, the
      ADRs to import (`<source ID> -> <new ID> <title> (<status>)`), each
      reused ADR and any `superseded by` change to it, each local entry
      whose `Decision` moves to the new ID (`<entry> Decision: ADR-NNN ->
      ADR-MMM`), each `Decision` remapped by its chain, and each ID
      rewrite in entry text. Ask `Write
      <n> entries and <m> ADRs?` with `Write them (recommended)` and
      `Cancel`.
   8. **Write.** Apply `pm-adr` `import` with the file list, the new IDs,
      the ID map, and the reused ADRs to supersede; skip it when every
      collected ADR is reused and none is superseded. When
      `ENGINEERING.md` is missing, create it (Guard); otherwise, with Bun,
      run `bun <pm-lint skill>/scripts/lint.ts fix <PM root>/ENGINEERING.md
      --root "<main worktree>"` for the layout findings step 1 found. Then
      write the entries: technology in alphabetical
      order ignoring case, principles appended by new ID, each field
      copied with the fit answers applied and ID mentions rewritten by the
      map. `Decision` is the mapped ID. Change the `Decision` of each
      local entry listed in step 7 as moving to a new ID; keep its other
      fields.
      `Source: <path>/<its PM root>ENGINEERING.md (<Name | EP-NNN>)`
      names the source entry by its source name or source ID, never
      rewritten by the map, with `<path>` relative to this repository's root with `/`
      separators when it is on the same drive, else absolute; imported
      ADRs' `Source` uses the same form. `Added` is today.
8. **Commit** the PM state (`<pm-setup skill>/references/commit.md`: Committing PM state), with the message
   `docs(pm): <add | change | remove> <name or EP-NNN> engineering`, or
   `docs(pm): import engineering from <repo name>` for `import`, whose one
   commit covers the ADRs and `ENGINEERING.md`. `view` never commits.

## Output

```markdown
## Engineering <Name | EP-NNN Title>

- Section: <Technology | Principles>
- Changed: <the change line, or added | removed>
- Decision: <ADR-NNN title (status) | none>
- Source: <source>
- PM state: <commit result>

## Do this next

1. <Run pm-adr new to record the reason | Run pm-engineering view | continue the current task>
   - Start with: <skill or command>
   - Done when: <observable check>
```

## Output (view)

```markdown
## Engineering

- Technology: <n>; principles: <n> (<c> command checks, <r> review checks); removed: <n>

| Technology | Kind | Version | Decision | Source |
| --- | --- | --- | --- | --- |
| <every technology, in file order> | | | | |

| ID | Principle | Applies to | Check | Decision |
| --- | --- | --- | --- | --- |
| <every principle, in file order> | | | | |

## Do this next

1. <Run pm-engineering add technology <name> | Run pm-engineering add principle <title> | continue the current task>
   - Start with: <skill or command>
   - Done when: <observable check>
```

## Output (import)

```markdown
## Engineering imported from <repo name>

- Written: <n> technologies, <n> principles; skipped: <n> (<names>)
- ADRs: <n> imported (<source ID> -> <new ID>, ...); <n> reused
- ID rewrites: <n> (<old> -> <new> in <entry or ADR>, ...)
- PM state: <commit result>

## Do this next

1. Run pm-engineering view to check the imported entries.
   - Start with: pm-engineering view
   - Done when: every imported entry shows its Decision and Source
```

The tables list every entry, and the import's lists name every skip,
ADR, and rewrite; they are exempt from the 5-bullet limit. A
`Decision` whose ADR is superseded or deprecated shows `(superseded)` and
recommends `pm-engineering change <entry> Decision <ADR-MMM>`.
