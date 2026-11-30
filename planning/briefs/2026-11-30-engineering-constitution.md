# Engineering constitution for new or existing repos

- Status: on roadmap (R-061), active
- Origin: planning/inbox/2026-11-30-1216-engineering-constitution.md
- Updated: 2026-11-30

## Problem

- A developer who starts using pm-skills in a repository has an empty `ENGINEERING.md`. Their engineering principles and technology already exist in another local repository that uses pm-skills. Today they re-enter each entry by hand with `pm-engineering add`, one question round per entry.
- Answers (2026-11-30): first version covers **another local repository** only (current-repo inference and new-repo interview are not in it). Entry point: a new `pm-engineering` mode. Outcome: one run fills a lint-clean `ENGINEERING.md` with technology and principles, each with a `Source`, and at least one command check. First consumer: a local repository that already uses pm-skills.

## Who and evidence

- Close variant dropped: `LOG.md` Dropped, `2026-11-25 R-035 pm-engineering infer from an existing repository. Reason: not needed now; recording technology by hand with pm-engineering add is enough (user, during R-035 design).`
- Matches `Not doing` in `STRATEGY.md`: "Inferring `ENGINEERING.md` from a repository (`pm-engineering infer`) ... Revisit: when a consumer asks for it, or after M5 Docs-site package 1.0.0 is done." M5 is `planned`, not done; no consumer request is recorded.
- The code partly does it: `skills/pm-engineering/SKILL.md` records technology and `EP-NNN` principles one entry at a time (`add`, `change`, `remove`); `pm-checkpoint` (`done`) runs principle command checks (R-036). There is no bulk mode, no interview, and `pm-init` does not ask for principles on a new repository.
- Origin brief `planning/briefs/2026-11-20-technology-and-engineering-principles.md` slice 2 already specified inference from manifests, lockfiles, config, agent files, and code; `pm-init` to run it on existing repos, `pm-setup` to offer it on upgrade.
- New in this idea: the word "constitution" (a single governing document of principles, as in GitHub Spec Kit's `constitution.md`), a new-repository interview path, and reading another local repository, especially one with pm-skills state (`ENGINEERING.md`, `decisions/`).
- ADR-009 Engineering file records state, ADRs reasons (accepted): `ENGINEERING.md` owned by `pm-engineering` is the record; a separate constitution file would conflict unless it is that file.

## Original idea

Add an 'engineering constitution' - can be for a new repo, worked out from the current repo, or given an existing local repo and work out and ask questions (especially if it's also using pm-skills)

## Proposal

- `pm-engineering import <path>`: read `<path>`'s PM root (from its agent file's `PM state directory`, default `planning/`), refuse when it has no `ENGINEERING.md`.
- One multi-select lists every source technology and principle; entries that match one here (same name, same rule) are listed as skipped. Then questions only for the fields of chosen entries that do not fit here (`Applies to` globs that match no path, `Check` commands whose tool is missing).
- For each chosen entry's `Decision`, import that ADR and its supersedes chain through `pm-adr import` (extended to take a file list), rewrite `Decision` to the new ID, and set `Source: <path>/<PM root>/ENGINEERING.md (<Name | EP-NNN>)`. Principles get new `EP` IDs here.
- Before writing, upgrade this repo's existing `ENGINEERING.md` to the current format, keeping its content (`pm-lint fix`, then the owner's corrections).
- One PM commit, `docs(pm): import engineering from <repo name>`. Docs site: nothing new, because no PM state, format, or setting is added; the entries and ADRs surface where they already do (the Decisions view; `ENGINEERING.md` is not exported since R-037 was dropped).

## Alternatives considered

| Option | Effort | Benefit | Cost |
| --- | --- | --- | --- |
| Do nothing: re-enter entries with `pm-engineering add` | none | No skills change, no rules bump | One question round per entry; ADR links are lost or copied by hand |
| Smallest: `pm-engineering import <path>`, entries only, `Decision: none` | S | Fast bulk copy | Breaks the user's sync requirement: entries lose their ADRs |
| **Recommended:** `pm-engineering import <path>` with named ADRs and their chains through an extended `pm-adr import` | M | Entries and ADRs arrive linked; reuses the import mapping | Two skills change; rules bump; renumbering and chain logic to rehearse |
| Full idea: import plus current-repo inference plus new-repo interview | L | Covers all three starting points | Reopens R-035 (dropped, Not doing); the user chose another local repo only for the first version |
| Separate constitution file | M | Familiar name (Spec Kit) | Contradicts ADR-009; the user rejected it |

Recommended: the third option. Strongest argument against: the source repo's ADRs carry its history and item IDs, so the import brings context that is foreign here. `Source` and `Item: none` mark that context, and nothing is lost.

## Challenges and answers

- 2026-11-30 Challenge: R-035 (inference) was dropped on 2026-11-25 and is in Not doing until a consumer asks or M5 is done. Answer: both apply. A consumer repository needs it now, which meets the revisit condition, and the new value is an interview that asks questions, not inference alone. Reason: user.
- 2026-11-30 Question: copied entries name the source repo's ADRs. Answer: ADRs and `ENGINEERING.md` stay in sync. `ENGINEERING.md` is the broad strokes, an AGENTS.md for *how* to deliver at a high level (for example "Work is proved through automated testing, using TUnit", then "See ADR-NNN"). The ADRs hold the detailed rules (how tests are written, which kind of test when, which constructs). `pm-engineering` and `pm-adr` must work side by side, so an entry's ADRs come with it. Reason: user.
- 2026-11-30 Question: how entries are confirmed. Answer: one multi-select of every source entry, then questions only for fields that need changing here. Reason: user.
- 2026-11-30 Question: a source repo without pm-skills state. Answer: refused; reading agent files or manifests is inference, which stays in Not doing. Reason: user.
- 2026-11-30 Question: this repo already has entries. Answer: "Bring it to latest spec/mode", clarified as: upgrade this repo's file to the current `ENGINEERING.md` format and keep its content. A source entry that matches one here (same technology name or same principle rule) is skipped and listed. Reason: user.
- 2026-11-30 Question: which ADRs come across. Answer: each ADR a chosen entry's `Decision` names, plus its supersedes chain. Each gets a new ID here, the entry's `Decision` is rewritten to the new ID, and the ADR's `Source` names the original path. Reason: user.
- 2026-11-30 Challenge: `pm-adr import <folder>` copies a whole folder only (`skills/pm-adr/SKILL.md` step 9), so a selective import needs a new input to it. Answer: extend `pm-adr import` to take a list of ADR files and reuse its mapping rules; `pm-engineering` calls it, so the two skills stay in sync (no second ADR writer). Reason: agent, following the user's sync answer.
- 2026-11-30 Challenge: copied entries can name paths and commands this repo lacks (`Applies to` globs, `Check` commands), and copied ADR prose names the source repo's `R-NNN` items. Answer: the multi-select is followed by questions for those fields only (user answer above); ADR bodies stay verbatim with `Item: none` and `Source` naming the original, as `pm-adr import` already does. Reason: agent.
- 2026-11-30 Challenge (strongest argument against): one consumer, about 4 hours a week, and `pm-engineering add` already works; the import saves typing, not capability. Answer: the user has a consumer now (the Not doing revisit condition), and keeping `ENGINEERING.md` in sync with its ADRs across repositories cannot be done by hand without losing the links. Reason: user.
- 2026-11-30 Challenge: a separate constitution file would conflict with ADR-009 Engineering file records state, ADRs reasons (accepted). Answer: the constitution fills `ENGINEERING.md` (Technology and Principles) in bulk; ADR-009 stands. Reason: user.

## Ramifications

| Area | Effect | Mitigation |
| --- | --- | --- |
| Data and migrations | Writes `ENGINEERING.md` and new ADR files; rewrites an existing `ENGINEERING.md` to the current format | Content kept; one PM commit, revertible; `pm-lint` checks the result |
| Security and privacy | Reads another local repository's PM root only | Never read config or env files (existing `pm-engineering` guard); read only `ENGINEERING.md` and the named ADRs |
| Performance | One read of one file plus the named ADRs | none found |
| User experience | One multi-select, then field questions only where needed | Skipped entries are listed, so nothing disappears silently |
| Operations and cost | none found | none found |
| Maintenance | `pm-adr import` gains a file-list input; `pm-engineering` gains a mode; `pm-help` row and the `pm-engineering` mode table change | Both skills change in one item; the import mapping stays in one place |
| Dependencies | Reads the PM file format of the source repo, which may be an older rules version | Upgrade the copied entries to the current format before writing; refuse a source without `ENGINEERING.md` |
| Reversibility | Fully reversible: `git revert` of the PM commit | none found |

Every skills change is a rules bump (`AGENTS.md`, Releases). `STRATEGY.md` Not doing names inference, not import; this brief records the revisit (consumer asked).

## Done when

- `pm-engineering import <path>` against a scratch repository whose `planning/ENGINEERING.md` has 2 technologies and 2 principles, one naming an ADR that supersedes another, writes a lint-clean `ENGINEERING.md` here with the chosen entries, each `Source` naming the source file and entry.
- The two ADRs arrive with new IDs, `Source` naming their original paths, the supersedes pair agreeing, and the entry's `Decision` naming the new current ID.
- An entry already present here is listed as skipped, and an existing `ENGINEERING.md` keeps its content and passes `pm-lint check`.
- A source with no `ENGINEERING.md` is refused with one line.
- `just validate` and `just test` pass, and `pm-help`'s skill guide row for `pm-engineering` names the `import` mode.

## Size and slicing

Size M, one item. Proposed: Serves V5, Milestone none (Unassigned; M4 Recorded technical decisions is done), Owner `agent`, Depends on none.

## Open questions

- Current-repository inference and a new-repository interview are not in this version. They stay in Not doing (R-035 pm-engineering infer from an existing repository, dropped); they can be revisited after this item ships.

## Decision

- 2026-11-30 Build it now: added as R-061 pm-engineering import from another pm-skills repo at the top of Next; R-030 Pre-push runs fast checks only moved to Later (Unassigned top) to keep Next at 5. Reason: a consumer repository that uses pm-skills needs it now, which meets the Not doing revisit condition for inference; this item is import, and inference stays in Not doing.
