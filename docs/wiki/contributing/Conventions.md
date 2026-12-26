# Conventions

The rules every change to this repository follows: skill structure, the PM state model, the docs
site, bounded PM actions, and Markdown.

- Keep each skill's directory name, YAML frontmatter `name`, and skill
  references consistent. Put user-facing workflow behavior in its
  `SKILL.md`; put reusable initial project files in `skills/pm-init/templates/`.
- Skills should use explicit triggers and guards, ordered steps, and fixed
  output templates. Preserve the lifecycle's handoffs and safety rules
  when changing an individual skill.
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
