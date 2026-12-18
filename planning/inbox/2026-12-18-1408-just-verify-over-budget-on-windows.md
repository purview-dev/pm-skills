# just verify takes about 55 s on Windows

- Captured: 2026-12-18 14:08
- Source: agent (R-066 done)
- Kind: tech-debt
- Affects: justfile, scripts/performance.test.ts
- Context: R-066 done
- Discuss: no
- Related: R-066
- Brief: none
- Reviewed: never

## Idea

On this Windows host `just verify` took 53 to 59 s at the end of R-066 (28.5 s earlier the same day), against the 30 s push budget. Git costs 0.3 to 0.6 s a call here, and the fast suite still holds real-git tests (pm-export's drift test, pm-lint's `--staged` test, now with 30 s timeouts). Measure on an unloaded run, then move the real-git cases out of `just test` like `sync.test.ts` and `land.test.ts`, or record the measured number in a `Version N` note.
