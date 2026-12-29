# Outputs

The fixed reply for each mode. `SKILL.md` holds the modes and the rules; the
steps are in `references/plan.md` and `references/build.md`.

## Output (plan)

```markdown
## Docs site: <ID> <title>

- Site: <site root> (modules: <list | none>)
- Export: <PM root>planning.json <present | missing: generation needed>
- Roadmap: <ID> <title> at <section> <position>
- PM state: <commit result>

## Next

- <Next outcome, status and observable check; omit if none>

## Note

- <challenges and answers, assumptions>
```

## Output (check)

```markdown
## Docs site check

- Site: <site root>, @purview-dev/pm-docs-site <installed | file:<path> (<version>) | template site> (minimum: <minimum>)
- Schema: the package reads <list>; the export is <k | none>; this skill reads <n>
- Modules: <list | none>. Views: <all | list | none>
- Result: <current | package below minimum (<installed> < <minimum>) | schema unsupported | template site (run upgrade) | first pm-docs-site check line>

## Next

- <Next outcome, status and observable check; omit if none>

```

## Output (scaffold, extend, upgrade)

```markdown
## Docs site <scaffolded | extended with <module or view> | upgraded>: <ID> <title>

- Site: <site root> (modules: <list | none>; views: <all | list | none>)
- Files: <n> written, <n> removed (<paths, or the count of template files>)
- Packages: <name version, one per package installed or updated>
- Verify: pm-docs-site check <pass | fail>, build <pass | fail | needs planning.json>
- Search: <n pages indexed | not built>
- Aspire: <added to <path> | left alone | already in <path> | no AppHost found>

## Next

- <Next outcome, status and observable check; omit if none>

## Note

- <title and description, the Aspire and test answers, extra config carried or not, views left off, git show HEAD:<path> to recover a removed file, commands for a repository without a justfile, the open acceptance checks>
```
