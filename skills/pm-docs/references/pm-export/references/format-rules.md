# Format rules (identical on every run)

Read these before writing the export. `SKILL.md` holds the modes, the guard,
and the field map; this file holds the rules every run follows.

1. Key order is the order in the field map in `SKILL.md`, which matches
   `references/planning.schema.json`. Never sort, never add a key.
2. Every key is present. Empty is `null`; an empty collection is `[]`.
3. Arrays are ordered: `roadmap.next` by position, `roadmap.later` by
   milestone order from `STRATEGY.md` with `Unassigned` last and then by
   position, `inbox` by file name, `briefs` by path, `adrs` by ID number, `risks.open` in
   register order (red, amber, green, then ID), and `log.done`,
   `log.dropped`, `log.reviews`, `board.activity`, `risks.closed`, and
   `risks.removed` newest first.
4. Values are copied, not summarised: no prose, no percentages, no
   judgements. Totals live in `counts` only.
5. Only `generatedAt`, `source.branch`, and `source.head` may differ between
   two runs over unchanged PM state. Everything else is a bug.
6. UTF-8, LF line endings, two-space indent, one trailing newline. `$schema`
   is the first key, with the value `"./planning.schema.json"`.
7. `position` is 1-based inside its roadmap section, the order of the
   item's block in `ROADMAP.md`. `schemaVersion`, the versions, and the
   counts are integers.
8. Text inside HTML comments is never read: the templates keep their
   examples there. A template placeholder (`[M1]`, `<path>`) or an empty
   value is `null`, and so is `none` in an optional field (`Milestone`,
   `Brief`, `Note`, `Target`, a risk's `Affects`, `Trigger`, `Mitigation`,
   `RAG override`, an inbox file's `Affects`, `Context`, `Brief`). A
   multi-line field joins its lines with one space.
9. In a `LOG.md` line, a full stop and a space separate the fields, so a
   field's final `.` is dropped (`Result: PR #41.` is `"PR #41"`). Strategy lines keep their
   words, including the final `.`, except `notDoing[].thing`.
