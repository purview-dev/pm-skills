# Core rules file review minors

- Captured: 2026-12-02 09:07
- Source: agent (R-047 done)
- Kind: tech-debt
- Affects: R-047
- Context: R-047 execute (final review)
- Discuss: no
- Related: 2026-12-01-2000-agents-top-guard-review-minors.md
- Brief: none
- Reviewed: never

## Idea

Minor findings from the R-047 final review, deferred:

- Unqualified "Shared definitions" citations that `scripts/rule-files.ts` does not catch, now ambiguous because `rules.md`, `formats.md`, `git.md`, and `upgrade.md` each have that heading: `(**RAG**, Shared definitions)` in `skills/pm-lint/references/rules.md:176` and the user-facing message in `skills/pm-lint/scripts/rules.ts:102`; `Timestamp: Shared definitions.` in `skills/pm-checkpoint/SKILL.md` step 1; `(Shared definitions)` in `skills/pm-init/templates/NOW.md:13`, which is copied into every consumer's `NOW.md`. Extend the catch-all to `(..., Shared definitions)` and scan `templates/`.
- `skills/pm-setup/SKILL.md` Repair step anchors the end marker after the last line of `## Communication contract`, which a rules-21 section no longer has; a section that lost its markers has no anchor.
- `scripts/rule-files.test.ts` lacks a final newline and blank lines between the new `describe` blocks.
- ADR-022 PM skills read a core rules file once per session: its Consequences say captures stay fast, but a capture reads all of `## Shared definitions` (about 10,000 characters), because Quick capture is an entry there; record that in a superseding note or the next ADR.
