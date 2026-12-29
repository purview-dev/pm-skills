# The Aspire step

Runs in `scaffold`, `extend aspire`, and the `upgrade` of a site without an
AppHost resource. `SKILL.md` holds the guard; this file holds the step.

1. **Detect** the AppHost: a project with `Sdk="Aspire.AppHost.Sdk"`, or an
   `apphost.mts` or `apphost.ts` that imports Aspire. None found: skip, and
   put `Aspire: no AppHost found.` in the `Note`. An AppHost that already
   has a `docs` resource: skip, with `Aspire: already in <path>.`
2. **Scope.** Reuse an explicit request or settled AppHost decision in the
   owning plan or checkpoint. Ordinary site upgrades leave the AppHost
   alone. If integration is genuinely in question, ask once; persist the
   answer in the owning plan or checkpoint, not merely the output Note.
   Edit the AppHost only with explicit authority.
3. **On yes, C#:** follow `templates/aspire/MODULE.md`, the ResourceKit or
   plain variant as its **Applies when** says.
4. **On yes, TypeScript:** in the AppHost file, after the other resources
   and before `build()`, in run mode only:

   ```ts
   // The project site: a local reading aid, so it runs only when the AppHost runs.
   const executionContext = await builder.executionContext.get();
   if (await executionContext.isRunMode.get()) {
       await builder.addViteApp('docs', '<site root from the AppHost folder>').withBun(true, ['--frozen-lockfile']);
   }
   ```

   Before editing, confirm the names against the AppHost's Aspire version:
   `aspire docs api get typescript/aspire.hosting.javascript/addviteapp`,
   `typescript/aspire.hosting.javascript/javascriptappresource/withbun`, and
   `typescript/aspire.hosting/distributedapplicationexecutioncontext` (or
   <https://aspire.dev>), and read properties the way the AppHost already
   does. Use the documented form when one differs, and name it in the
   `Note`. Never edit `.aspire/modules/`.
5. **Tests.** If composition tests exist, add the two tests in
   `MODULE.md` **Tests** as part of the authorised AppHost change. Honour
   an explicit exclusion; do not ask separately to verify the change.
   With no composition tests, use the Check step.
6. **Check.** C# AppHost — as `MODULE.md` **Check** says. TypeScript
   AppHost — run the AppHost (`aspire run`) and confirm the `docs` resource
   serves the Home page, then stop it.
