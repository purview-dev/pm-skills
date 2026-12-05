# The Aspire step

Runs in `scaffold`, `extend aspire`, and the `upgrade` of a site without an
AppHost resource. `SKILL.md` holds the guard; this file holds the step.

1. **Detect** the AppHost: a project with `Sdk="Aspire.AppHost.Sdk"`, or an
   `apphost.mts` or `apphost.ts` that imports Aspire. None found: skip, and
   put `Aspire: no AppHost found.` in the `Note`. An AppHost that already
   has a `docs` resource: skip, with `Aspire: already in <path>.`
2. **Ask** one choice question: `Add the docs site to the Aspire AppHost
   <path>?` with `Add it (recommended)` and `Leave the AppHost alone`, and
   the `Explain <ID>` escape option for the active item. Record the answer
   in the `Note` (`Aspire: added to <path>` or `Aspire: left alone at the
   user's request`). The AppHost edit is the record of a yes; a no is not
   stored.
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
5. **Tests.** Only when the repository has AppHost composition tests, ask
   `Add the two AppHost tests?` with `Add them (recommended)` and `Skip the
   tests`, and the `Explain <ID>` escape option for the active item. On
   yes, add the two tests in `MODULE.md` **Tests**. Record the answer in
   the `Note`; with no composition tests, add none and say so.
6. **Check.** C# AppHost — as `MODULE.md` **Check** says. TypeScript
   AppHost — run the AppHost (`aspire run`) and confirm the `docs` resource
   serves the Home page, then stop it.
