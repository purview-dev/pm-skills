# ADR-023 The managed section keeps only the skill table, the rule index, and the budgets

- Status: accepted
- Date: 2026-12-02
- Category: architecture
- Supersedes: ADR-022
- Item: none
- Source: none

## Context

ADR-022 kept Read before deciding and the Non-interruption rules inline in
the managed section and capped it at 15,000 characters. That loaded about
3,740 estimated tokens in every session, including sessions with no PM work,
and left the section at 14,973 characters: no headroom for the performance
budgets the layer now enforces. The rules are read by a PM skill before its
first step anyway, so keeping a second copy inline pays for them twice.

## Decision

- The managed section holds only the skill table, the `## Rule files` index,
  and `## Performance`. Read before deciding and the Non-interruption rules
  move to `skills/pm-setup/references/rules.md`, beside the rules they belong
  to.
- Every PM skill reads `rules.md` once per session, before its first step;
  every other rule file is read when a step cites it.
- `scripts/section-budget.ts` keeps the 15,000-character cap and requires
  `## Rule files` and `## Performance`, not the two moved headings.
- `scripts/performance.test.ts` enforces the lower context budgets this
  makes possible, measured in this repository and in an installed consumer.

## Alternatives

- Keep ADR-022 and raise the 15,000-character cap: every session keeps
  paying about 1,800 more tokens for rules most sessions never use.
- Move only the Non-interruption rules and keep Read before deciding inline:
  saves most of the cost but leaves a rule that is cited only by three skills
  in the always-loaded set.
- One rule file per topic: smaller reads, but most skills cite several topics,
  so a PM session reads more files.

## Consequences

- The installed `always` session drops from about 3,740 to about 1,600
  estimated tokens; this repository's from about 4,300 to about 2,100.
- A PM session reads `rules.md` once, as ADR-022 already required, so its
  total cost does not grow.
- Workflow skills that never run a PM skill no longer see the
  Non-interruption rules; the managed section still names them and every
  `pm-*` skill reads them first.
- The section has room for the performance budgets and for future rules, so
  a rules change no longer fails `validate` on size alone.
