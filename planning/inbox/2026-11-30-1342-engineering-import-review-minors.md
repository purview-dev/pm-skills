# pm-engineering import review minors

- Captured: 2026-11-30 13:42
- Source: agent (R-061 done)
- Kind: tech-debt
- Affects: R-061
- Context: R-061 done
- Discuss: no
- Related: none
- Brief: none
- Reviewed: never

## Idea

Deferred minors from the R-061 final review of `skills/pm-engineering/SKILL.md` step 7 (import): (1) the entry multi-selects drop the `Explain <ID>` escape, which departs from Asking the user, and fit-question `Explain` should read the source `ENGINEERING.md`; (2) the base for resolving paths is not stated (local `Source` against the main worktree root, `<path>` against the cwd), and the `Source`-based skip in 7.3 does not resolve paths; (3) a dangling `ADR-NNN` mention in entry text with no source file has no defined handling (stop, or map to `<repo> ADR-NNN`); (4) import skips `add`'s ADR-contradiction search and Challenge checks 1, 2, and 5; (5) singular wording (`Import 1 entries`, `Write 1 entries`).
