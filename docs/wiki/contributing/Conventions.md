# Conventions

The rules every change to this repository follows: skill structure, the PM state model, the docs
site, bounded PM actions, and Markdown.

- Keep each skill's directory name, YAML frontmatter `name`, and skill
  references consistent. Put user-facing workflow behavior in its
  `SKILL.md`; put reusable initial project files in `skills/pm-setup/references/pm-init/templates/`.
- Rule ownership: repository invariants in AGENTS.md, shared policy in the shared rule files, operation selection in SKILL.md, detailed procedures in references, deterministic checks in scripts. Cite policy rather than duplicating it.
- Write narrow descriptions stating when to use a skill. Multi-operation skills route to one procedure; do not preload unrelated modes. Add a skill only for a distinct, recurring user outcome; otherwise extend its existing owner.
- Define observable acceptance criteria before work. Completion demonstrates each criterion and each requested artifact; partial and blocked work stays incomplete. Test negative paths, stale evidence, missing criteria, repeated answers, and unauthorised continuation.
- Preserve the lifecycle handoffs and safety rules. Prefer the simplest workflow that achieves the outcome, and concise output with evidence and next actions.
- Design basis: [OpenAI skills](https://developers.openai.com/api/docs/guides/skills), [Agent Skills specification](https://agentskills.io/specification), and [Building effective agents](https://www.anthropic.com/research/building-effective-agents).
- Preserve the PM state model used by the templates and skills: roadmap
  IDs are `R-NNN` and never reused; `NOW.md` in the configured PM root
  holds the single active item; `ROADMAP.md` separates ordered `Next` from
  `Later`; and parked ideas each have their own inbox file.
- Every skill feature considers the docs site. When a skill adds or changes
  PM state, a file format, a setting, or a record a user would browse (items,
  briefs, risks, ADRs, and the like), its design states how `pm-docs-site`
  surfaces it: a view, a page, a list with grouping, filters, and search, a
  field on an existing view, or nothing, with the reason. Build the surface in
  the same item, or add a roadmap item for it before the item closes. New
  views go in `packages/pm-docs-site` (a new page is a package release, not
  a site edit), as rich interactive React islands.
- A change to the docs-site package's surface changes every place that
  states it, in the same commit: the page, option, or command in
  `packages/pm-docs-site/` with its `README.md`,
  `docs/wiki/guide/Docs-Site-Package.md`, `pm-docs-site`'s `SKILL.md` (the
  modes table, the views list, `Minimum package version`) and
  `references/spec.md`, and `docs/wiki/Home.md` when a whole view or module
  moves. `scripts/validate.ts` enforces the schema sentence, the view list,
  and the version pins, so a stale statement fails `just validate` rather
  than reaching a reader.
- Keep PM workflow actions bounded: PM skills operate on PM state in the
  main worktree, except a completion record on the item's branch, and commit
  only that PM root, as defined by *Committing PM state* in
  `skills/pm-setup/references/git.md`. They never commit code, specs, plans, or
  agent instruction files, and never push or merge. The only branch they
  create is the item's feature branch (`pm-next`), and they move between
  branches only as *Feature branches* in `git.md` allows: pull
  first with `--ff-only`, and stay put when the user asks, during an
  interruption, or while a pull request is pending.
  `pm-docs-site`'s build modes and its `maintain` mode are the only skill steps
  that write code; keep them bounded by Non-interruption rule 9, and keep
  maintenance (dependencies, tooling, CI, docs, updates) proportionate as
  `proportionality.md` defines rather than adding a roadmap item or a plan to
  every change.
- Markdown follows the repository's configured markdownlint defaults.
  Long lines are allowed (`MD013` is disabled).

- New product/delivery disciplines extend the existing capability routers, not the discoverable inventory. Validate the selected mode, graph links, scope, stale-review detection, outcome provenance and negative cases. The optional delivery index references existing artifacts; it never replicates the product book or evidence ledger.
