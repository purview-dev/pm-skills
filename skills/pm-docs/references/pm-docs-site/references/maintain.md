# Steps: maintain

The maintenance mode: bring an existing docs site back to a compatible,
buildable state without planning an item, pausing the active work or touching
unrelated files. `SKILL.md` holds the package rules, the modes table and the
guard; `references/build.md` step 9 holds the verification both share.

## Steps (maintain)

1. **Find the site** as in plan step 1. No site: reply `No docs site. A new one
   is planned with pm-docs-site plan.` Stop.
2. **Run `check`** (plan.md: Steps (check)) to establish the actual finding:
   `package below minimum`, `schema unsupported`, `dependency pinned`, `not
   installed`, `template site`, or `current`. Report that finding, not an
   assumption about it. `current` with a passing build ends here: say so and
   change nothing.
3. **Record what is the user's.** Note the working-tree state of every path
   this run may write: `<site root>/package.json`, its lockfile
   (`bun.lock`, `package-lock.json`, `pnpm-lock.yaml` — the one the repository
   has), and `<PM root>/planning.json` when the export is stale. Never stage,
   stash, discard or commit anything that was already changed there.
4. **Update the package.** Apply `references/build.md`: Steps (upgrade), step 2
   for a package site and steps 3 to 7 for a template site. Both are the same
   work `maintain` needs; they do not need an active item here. Keep the
   dependency at `latest` (spec rule 8). On failure, report the command's first
   line: a registry, network or scope failure changes nothing and is not a
   reason to plan anything.
5. **Compatibility.** The export is a derived artefact: regenerate it rather
   than reporting it. Run `<pm-docs skill>/references/pm-export/scripts/export.ts write` when
   `<PM root>/planning.json` is missing, when its `schemaVersion` is below or
   above the site's `schemaVersions`, or when `export.ts check` reports it
   stale, then re-run `check`. Report `Build: needs <PM root>planning.json` only
   when generating it fails, with the exporter's first line. When the installed
   package cannot read the export even at `latest`, reply `The export is
   schemaVersion <k> and @purview-dev/pm-docs-site <version> reads <list>. The
   site needs a package release that reads <k>.` and stop: that is a genuine
   downstream incompatibility, reported as such.
6. **Validate** as in `build.md` step 9: `bun run check`, then `bun run build`
   in the site root; confirm `dist/pagefind/pagefind-entry.json` and report its
   `page_count`. A failed build is investigated once: read the first error, fix
   it when the fix is inside the site root or its options, and rebuild. Report
   the build's real result either way.
7. **Reconcile an existing item, never create one.** When `ROADMAP.md` holds a
   maintenance item for this work — its `Note` names `pm-docs-site` and the
   upgrade, or its title is the docs-site upgrade — and its `Done when` is now
   met, close it with `pm-item done <ID>` (one PM commit) and say so. That is a
   record, not a claim: it needs no free `NOW.md` and no branch switch, so do
   not ask whether to pause or finish the active item. Leave `NOW.md` and its
   checkpoint exactly as they were. When no such item exists, create none: this
   is maintenance.
8. **Verify the boundary.** The paths changed are the site root, its lockfile
   and, when refreshed, the export. Nothing else changed; the active item is
   still active at its stage; staged changes are still staged. On a mistake,
   restore only the paths this run wrote.
9. Show the output (`references/outputs.md`). The workflow, the user or the
   commit policy commits the files.
