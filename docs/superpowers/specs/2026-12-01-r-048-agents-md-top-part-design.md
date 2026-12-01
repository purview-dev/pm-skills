# R-048 Repository AGENTS.md top part into dedicated files: design

- Item: R-048 Repository AGENTS.md top part into dedicated files (M6 Lean agent context, serves V2)
- Brief: `planning/briefs/2026-11-22-agent-context-tidy.md`
- ADRs: writes ADR-021 Repository instructions live in the contributing wiki; follows ADR-008 Context cost is estimated as characters / 4 and ADR-020 Managed section points to pm-setup reference files.
- Size: a small change. No `skills/` change, so no rules bump.

## Intent

The top part of `AGENTS.md` (before `<!-- pm-skills:start -->`) is 18,352 characters and loads in every session. Cut it to 3,000 characters or less without losing any instruction, so every session in this repository loads less (M6).

## Goals

- The top part is 3,000 characters or less and indexes the files that hold its content.
- Every instruction in today's top part survives in exactly one file.
- `just lint-check` and `just validate` pass.

## Non-goals and anti-goals

- No change to the managed section, `skills/`, or the rules version.
- Anti-goal: rewriting rules while moving them. Text moves; only duplicates against the existing wiki pages are merged and stale lines corrected.
- Anti-goal: a second copy of the same instructions (agent copy plus wiki copy).

## Approaches

- **Merge into `docs/wiki/contributing/` (chosen by the user).** One source that agents, the wiki, and the docs site read; the existing pages are corrected on the way. Cost: denser wiki pages.
- A new agent-only folder (`docs/agents/`): smallest diff, but duplicated and drifting.
- Nested `AGENTS.md` files per folder: support varies by agent, so some agents would miss them.

## Design

### What stays in `AGENTS.md` (target about 2,500 characters)

- `# Agent instructions` and one paragraph: this repository packages the `pm-*` skills, dogfoods them (`planning/` is live PM state, changed only through the `pm-*` skills), and `just setup-skills` runs once per clone.
- A short `## Rules that always apply` list:
  - every `skills/` change is a rules bump (marker version, upgrade note when the rules change);
  - an export format change edits the schema, the example, the SKILL.md field map, and `planning.ts` together;
  - a PM file format change edits its `pm-lint` rule in the same commit;
  - a new shipped skill goes in the README, managed-section, `pm-setup` inventory, and `pm-help` tables;
  - skills stay framework-neutral (handoffs live in `config.md`);
  - run `just lint-check` before pushing.
- `## Where things are`: a table of file, what it holds, read when.

### Where the rest goes (`docs/wiki/contributing/`)

| File | Content from today's `AGENTS.md` |
| --- | --- |
| `Architecture.md` (new) | Project structure and architecture: the lifecycle, `pm-export` (schema contract, scripts), `pm-lint`, `pm-docs-site` and the package, `docs-site/`, maintaining the managed section and its versions |
| `Development.md` (existing) | Build, test, and lint: tools, `just` recipes, markdownlint, hooks, adding a shipped, repo-local, or CLI-installed skill. Merged with the current page; stale lines fixed (for example `just validate` no longer checks `docs-site/` against templates) |
| `Versions-and-Releases.md` (new) | Releases, the release and publish workflows, version order, `just bump`, `check-version.ts` rules, rules bumps |
| `Conventions.md` (new) | Repository conventions |
| `Repository-Layout.md` (existing) | Kept; overlap with `Architecture.md` removed |

- `docs/wiki/_Sidebar.md` lists the new pages; the README contributing links cover them.
- Docs site: no new view; the wiki pages already render there.

### Guard

- `scripts/validate.ts` fails when the `AGENTS.md` top part is over 3,000 characters, or when a relative link in it points to a missing file (builder's call).

## Left to the builder

- Exact wording of the paragraph and index, within the limit.
- Section order inside each wiki page, and how the moved text merges with the existing pages.
- Verify with `bun skills/pm-help/scripts/context.ts --root .` that the `always` line drops by about 3,900 tokens.
