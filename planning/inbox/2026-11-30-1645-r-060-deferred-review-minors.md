# R-060 deferred review minors

- Captured: 2026-11-30 16:45
- Source: agent (R-060 done)
- Kind: tech-debt
- Affects: R-060
- Context: R-060 done
- Discuss: no
- Related: none
- Brief: none
- Reviewed: never

## Idea

The R-060 final review left five minors in `packages/pm-docs-site`: (1) `boardUrl`'s JSDoc sits orphaned above `queryKey` (`src/lib/board.ts:147-151`). (2) The `stripComments` docstring in `test/helpers.ts` reads `A ' or "" string`. (3) A double blank line at `src/loaders/adrs.ts:35-36`, and `test/helpers.test.ts`, `test/integration.test.ts`, `test/records-loader.test.ts` lack a final newline. (4) `hydratedBody` in `test/hydration.test.ts` matches only a column-0 `const hydrated = async (...) =>` arrow. (5) The kill-after-start test in `test/helpers.test.ts` calls `rmSync` without `maxRetries`, so a Windows EBUSY after the kill can flake it.
