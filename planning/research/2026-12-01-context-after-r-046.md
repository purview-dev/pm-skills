# Context after R-046 2026-12-01

- Item: R-046 Upgrade, format, and git rules move to references
- Command: `bun skills/pm-help/scripts/context.ts --root .`
- Commit: `feat/r-046-upgrade-format-and-git-rules-move-to-references`, after the skills citation commit
- Estimate: characters / 4 (ADR-008 Context cost is estimated as characters / 4)
- Baseline: `planning/research/2026-11-24-context-baseline.md`

## Report

| Session | Est. tokens | Largest |
| --- | --- | --- |
| always | 14,100 | AGENTS.md#pm-skills 9,500; AGENTS.md#Project structure and architecture 2,100; AGENTS.md#Build, test, and lint 2,000 |
| resume | 36,800 | AGENTS.md 14,100; planning/STRATEGY.md 5,900; skills/pm-setup/references/git.md 4,200 |
| claim | 57,100 | AGENTS.md 14,100; planning/STRATEGY.md 5,900; planning/briefs/2026-11-22-agent-context-tidy.md 4,900 |
| checkpoint | 44,800 | AGENTS.md 14,100; planning/STRATEGY.md 5,900; skills/pm-checkpoint/SKILL.md 5,100 |
| review | 38,000 | AGENTS.md 14,100; planning/STRATEGY.md 5,900; skills/pm-setup/references/git.md 4,200 |

## Against the baseline

| Session | 2026-11-24 baseline | Before R-046 (2026-12-01) | After R-046 |
| --- | --- | --- | --- |
| always | 21,700 | 23,500 | 14,100 |
| resume | 31,800 | 36,200 | 36,800 |
| claim | 46,400 | 57,700 | 57,100 |
| checkpoint | 40,400 | 47,500 | 44,800 |
| review | 35,200 | 40,800 | 38,000 |

## Findings

- `always` is 7,600 below the baseline (the Done when asks for at least 6,500) and 9,400 below its value before this item. The managed section is now 37 KB.
- PM sessions stay about level. Every non-`always` session now counts all four rule files through the `AGENTS.md` citations (about 10,000 tokens together), which offsets the cut there. That overstates the cost, because a session reads a file only at the step that cites it.
- The other session rows grew between the baseline and this item because `STRATEGY.md` and the active brief grew, not because of the rules.

## Next

- R-047 Core rules file and a 15 KB managed section moves the remaining shared rules into `rules.md` and brings the section to 15,000 characters or less.
