# AGENTS.md top-part guard review minors

- Captured: 2026-12-01 20:00
- Source: agent (R-048 done)
- Kind: tech-debt
- Affects: R-048
- Context: R-048 execute (final review)
- Discuss: no
- Related: 2026-12-01-2010-docs-site-relative-md-links.md
- Brief: none
- Reviewed: never

## Idea

Minor findings from the R-048 final review, deferred:

- `scripts/agents-top.ts`: the link regex skips links with a title (`[X](path "title")`), so a titled index link to a missing file passes.
- Link existence is case-insensitive on Windows and case-sensitive in CI, so a wrongly cased link passes locally.
- `agentsTop` cuts at the first pm-skills start-marker prefix, even one quoted in backticks; match it at the start of a line. pm-lint has the same blind spot: a backticked HTML comment opener in a PM file is reported as `format/unclosed`.
- `scripts/validate.ts` throws instead of failing when `docs/wiki/contributing/` is missing.
- The setup-skills line and the dogfood sentence repeat across `AGENTS.md`, `Architecture.md`, and `Development.md`; `Repository-Layout.md` omits `pm-lint/scripts/markdown.ts`, `pm-help/scripts/map.ts`, `sources.ts`, and `references/sessions.json`; `Development.md` omits `just pm-sync`; no blank line between the `AGENTS.md` index table and the marker.
