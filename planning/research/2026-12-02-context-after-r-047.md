# Context after R-047 2026-12-02

- Item: R-047 Core rules file and a 15 KB managed section
- Command: `bun skills/pm-help/scripts/context.ts --root .`
- Commit: `feat/r-047-core-rules-file-and-a-15-kb-managed-section`, after the pm-help diagnose commit
- Estimate: characters / 4 (ADR-008 Context cost is estimated as characters / 4)
- Baseline: `planning/research/2026-11-24-context-baseline.md`

## Report

| Session | Est. tokens | Largest |
| --- | --- | --- |
| always | 3,500 | AGENTS.md#pm-skills 3,000; AGENTS.md#Where things are 300; AGENTS.md#Rules that always apply 200 |
| resume | 33,200 | skills/pm-setup/references/rules.md 7,500; planning/STRATEGY.md 5,900; skills/pm-setup/references/git.md 4,300 |
| claim | 54,500 | skills/pm-setup/references/rules.md 7,500; planning/STRATEGY.md 5,900; planning/briefs/2026-11-22-agent-context-tidy.md 4,900 |
| checkpoint | 41,100 | skills/pm-setup/references/rules.md 7,500; planning/STRATEGY.md 5,900; skills/pm-checkpoint/SKILL.md 5,200 |
| review | 35,000 | skills/pm-setup/references/rules.md 7,500; planning/STRATEGY.md 5,900; skills/pm-setup/references/git.md 4,300 |

## Against the baseline

| Session | 2026-11-24 baseline | After R-046 (2026-12-01) | After R-047 |
| --- | --- | --- | --- |
| always | 21,700 | 14,100 | 3,500 |
| resume | 31,800 | 36,800 | 33,200 |
| claim | 46,400 | 57,100 | 54,500 |
| checkpoint | 40,400 | 44,800 | 41,100 |
| review | 35,200 | 38,000 | 35,000 |

## Findings

- `always` is 18,200 below the baseline. The managed section is 12,070 characters (about 3,000 tokens), under the 15,000 cap that `just validate` now enforces, with about 2,900 characters of headroom. The rest of the drop since R-046 is R-048, which moved this repository's top part of `AGENTS.md` into the contributing wiki.
- PM sessions fell by 2,600 to 3,700 tokens since R-046. `rules.md` (7,500) is now the largest file in every PM session; it replaces the section text those sessions loaded through `AGENTS.md`.
- R-049 Trim the largest SKILL.md files compares against these `claim` (54,500) and `checkpoint` (41,100) lines.
- `STRATEGY.md` (5,900) is the second largest file in every PM session and is not rules text.

## Next

- R-062 Re-rehearse the guards after the context cut checks that agents follow the Non-interruption rules and the `rules.md` rules on this layout (assumption A7).
