# Docs site leaves relative .md links unresolved

- Captured: 2026-12-01 20:10
- Source: agent (R-048 execute)
- Kind: bug
- Severity: minor
- Affects: packages/pm-docs-site
- Context: R-048 execute (final review)
- Discuss: no
- Related: none
- Brief: none
- Reviewed: never

## Idea

The `@purview-dev/pm-docs-site` repo-docs loader does not rewrite relative `.md` hrefs. The existing build emits raw hrefs such as `docs/wiki/guide/Installation.md` on `/project/readme/` and `../../../AGENTS.md` on `/docs/contributing/development/`, which 404 on the site. R-048 adds more of them: the `AGENTS.md` index links and the cross-links between the contributing pages. They work on GitHub and in the wiki.

## Reproduction

Run `just docs-preview` and open `/project/readme/`: the Installation link goes to the raw href `docs/wiki/guide/Installation.md` and returns 404. This happens on every build; the evidence is the existing build output in `docs-site/dist/`.
