# PM file formats

Part of the pm-skills rules, installed with `pm-setup`. The version of record is `Rules version` in `<PM root>/config.md`.

## Shared definitions

- **Inbox file:** one idea per file at
  `<PM root>/inbox/<YYYY-MM-DD-HHMM>-<slug>.md`, written by `pm-park` and
  `pm-discover`, in this format:

  ```markdown
  # <Short title, max 8 words>

  - Captured: <YYYY-MM-DD HH:MM>
  - Source: user | agent (<skill or item ID and stage>)
  - Kind: feature | bug | improvement | question | inspiration | tech-debt
  - Severity: blocker | major | minor | cosmetic
  - Affects: <R-NNN, component, or path | none>
  - Context: <active item ID and stage, or none>
  - Discuss: yes | no
  - Related: <IDs, inbox files, or briefs | none>
  - Brief: <path, once pm-shape has started one | none>
  - Reviewed: <YYYY-MM-DD, set when pm-review keeps it parked | never>

  ## Idea

  <the words as given, verbatim>

  ## Reproduction

  <steps, how often it happens, and the evidence: error text, log,
  screenshot, or failing test — bugs only>

  ## Links

  - <URLs, file paths, or screenshots given with the idea>

  ## Notes

  - <YYYY-MM-DD> <text appended later, verbatim>
  ```

  Older inbox files may lack fields; treat missing fields as `none`, `no`,
  or `never`. `Severity` and `## Reproduction` are written for `Kind: bug`
  only, by `pm-bug`.
- **Brief:** the persistent record of shaping one idea, at
  `<PM root>/briefs/<R-NNN or YYYY-MM-DD>-<slug>.md`, written by
  `pm-shape`. Headings, in order: `Problem`, `Who and evidence`,
  `Original idea`, `Proposal`, `Alternatives considered`, `Challenges and
  answers`, `Ramifications`, `Done when`, `Size and slicing`, `Open
  questions`, `Decision`. Its header lists `Status` (`shaping`, `parked`,
  `on roadmap (<ID>)`, `done`, `dropped`), `Origin`, and `Updated`. An
  optional `## Revisions` heading after `Decision` holds dated corrections
  written by `pm-revise`; a brief without one is complete.
- **Stack file:** `<PM root>/STACK.md`, the newest-first list of suspended
  operations written by `pm-checkpoint` (`push`, `pop`). Optional: a missing
  file is an empty stack. It is session memory, not a plan, so `pm-export`
  does not export it. A **stack entry** holds the item, its `Done when`, the
  branch, the stage, the brief, spec, plan, milestone, the item's serves,
  owner, size, depends on, revisits, and note, the started date, the reason it
  was suspended, and its checkpoint block.
- **Pause file:** `<PM root>/PAUSE.md`, the session's position written by
  `pm-pause`: `Paused`, `Session` (a branch, matched like `NOW.md`),
  `Item`, `Running` (the skill or workflow and its step), `Files`, the
  uncommitted files outside the PM root, and a `## Resume with` block
  (`Next action`, `Start with`, `Open question`) and `## Context`. It holds
  one pause and points to the PM files that hold the decisions; it never
  holds a decision only. Optional: a missing file means no pause.
  `pm-resume` continues a pause whose `Session` matches and then deletes
  the file, the one write `pm-resume` makes. It is session memory, so
  `pm-export` does not export it.
- **Bug:** an inbox file with `Kind: bug`, written by `pm-bug`, carrying
  `Severity`, `Affects`, and a `## Reproduction` block. It is triaged like
  any other inbox file (`pm-review`), shaped when the fix needs design
  (`pm-shape`), and closed like any item once its outcome is a roadmap
  item, at which point the inbox file is deleted. A bug is never a second
  state system. `Severity` drives the recommendation: `blocker` is fixed
  before the active item continues, `major` and `minor` are scheduled,
  `cosmetic` is parked.
- **Risk register:** `<PM root>/RISKS.md`, written only by `pm-risk`. It
  has three sections: `## Open` (ordered red, amber, green, then by ID),
  `## Closed` (newest first), and `## Removed` (one line per risk recorded
  in error, so its ID is never reused). Optional: a missing file is an
  empty register. A **risk** is one `### RK-NNN <Title>` block in this
  format:

  ```markdown
  ### RK-001 <Title, max 8 words>

  - Likelihood: low | medium | high
  - Impact: low | medium | high
  - RAG: red | amber | green
  - RAG override: <reason | none>
  - Status: open | mitigating | accepted | closed
  - Owner: agent | user | both
  - Affects: <R-NNN, milestone, component, or path | none>
  - Trigger: <the observable signal that it is happening | none>
  - Mitigation: <action, or the R-NNN item that carries it | none>
  - Raised: <YYYY-MM-DD> (<user | agent (<skill or item ID and stage>)>)
  - Reviewed: <YYYY-MM-DD | never>
  - Closed: <YYYY-MM-DD>: <reason> (closed risks only)
  ```

  A removed risk is `- <YYYY-MM-DD> RK-NNN <title>. Reason: <reason>.`
  under `## Removed`.
- **ADR:** one technical decision (architecture, technology, library, or
  pattern) at `<PM root>/decisions/ADR-NNN-<slug>.md`, written only by
  `pm-adr`:

  ```markdown
  # ADR-001 <Title, max 8 words>

  - Status: proposed | accepted | superseded by ADR-NNN | deprecated
  - Date: <YYYY-MM-DD>
  - Category: <architecture | data | security | tooling | testing | operations | another word>
  - Supersedes: <ADR-NNN | none>
  - Item: <R-NNN | none>
  - Source: <imported path | none>

  ## Context

  ## Decision

  ## Alternatives

  ## Consequences
  ```

  `Category` is free text; the list is the suggested set. An accepted ADR
  is never rewritten: a change is a new ADR that supersedes it.
  `pm-checkpoint` (`done`) accepts the proposed ADRs that the item's spec
  names and whose `Item` is that item, so `proposed` means a decision not
  yet built.
- **Engineering file:** `<PM root>/ENGINEERING.md`, an **Optional file**
  (a missing file is empty), written only by `pm-engineering`, or by
  `pm-checkpoint` (`done`) through its write steps (ADR-014). It records
  the current state: the technology in use and the principles work must
  follow. The reason beyond one line lives in the ADR its `Decision` names.
  Three sections, in order: `## Technology` (alphabetical), `## Principles`
  (by ID), and `## Removed` (newest first, one line per removed entry):

  ```markdown
  ### <Name>

  - Kind: runtime | framework | library | tool | service
  - Version: <version or range | none>
  - Reason: <one line>
  - Decision: <ADR-NNN | none>
  - Source: <file and heading, URL, or user (<YYYY-MM-DD>)>
  - Added: <YYYY-MM-DD>

  ### EP-001 <Title, max 8 words>

  - Rule: <one or two sentences>
  - Applies to: <comma-separated globs | all>
  - Check: `<command>` | review
  - Decision: <ADR-NNN | none>
  - Source: <file and heading, URL, or user (<YYYY-MM-DD>)>
  - Added: <YYYY-MM-DD>
  ```

  A removed entry is `- <YYYY-MM-DD> <Name | EP-NNN title>. Reason:
  <reason>.` under `## Removed`. `Kind` is free text; the list is the
  suggested set. `Source` is never empty. A `Decision` names an ADR that is
  not superseded or deprecated.
