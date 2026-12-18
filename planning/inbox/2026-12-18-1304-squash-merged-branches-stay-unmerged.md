# Squash-merged item branches stay listed as unmerged

- Captured: 2026-12-18 13:04
- Source: agent (R-066 design)
- Kind: bug
- Severity: minor
- Affects: pm-next
- Context: R-066 design
- Discuss: no
- Related: R-066
- Brief: none
- Reviewed: never

## Idea

After a squash merge, `git branch -a --no-merged origin/main` still lists the item branch, so the **Claimed on a branch** scan in `pm-next` reads every old item branch. `pm-ship` (R-066) deletes the local branch after a merge it sees, but branches merged before it, or by hand, stay.

## Reproduction

In this repository, `git branch -a --no-merged origin/main` lists feat/r-015, feat/r-035, feat/r-047, feat/r-053, and feat/r-054; R-047 merged as #72 with a squash. Every run.
