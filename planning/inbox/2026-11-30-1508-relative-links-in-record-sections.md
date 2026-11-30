# Relative links in record sections go nowhere

- Captured: 2026-11-30 15:08
- Source: agent (R-060 design)
- Kind: bug
- Severity: minor
- Affects: packages/pm-docs-site
- Context: R-060 design
- Discuss: no
- Related: none
- Brief: none
- Reviewed: never

## Idea

A relative Markdown link in a brief or inbox section resolves page-relative, as on ADR pages, and goes nowhere. A fix needs its own design: map links to PM records to their site pages, or add a repository URL option the site lacks today. Won't fix in R-060 (from the R-052 review, inbox 2026-11-26-1855).

## Reproduction

Write `[spec](../../docs/x.md)` in a brief section, build the docs site, and open the brief page: the link points under `/plan/briefs/<slug>/` and returns 404.
