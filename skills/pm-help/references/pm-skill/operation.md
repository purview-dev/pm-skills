# pm-skill operation

**Outcome:** Show actual changed instructions and validation, behavioural outcomes or explicitly unrun evaluations; do not claim parity from prose alone.

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Create original, focused, host-neutral skills; do not copy external skill
text or enforce unnecessary ceremony. Inspect the repository's skill
conventions and existing overlapping guidance before authoring.

1. Define intent, activation and non-activation, prerequisite authority,
   allowed writes, workflow handoffs, observable Outcome and failure modes.
   Choose an existing skill/reference extension over a new skill when
   it is the same responsibility.
2. Write minimal examples that fail before the proposed change, including
   naive natural-language activation, explicit non-trigger, interruption,
   forbidden writes and incomplete evidence. Record actual failures
   where an approved agent adapter is available; otherwise label unrun.
3. Make the smallest coherent change. Use trigger-focused descriptions,
   bounded reference reads, one source of truth, clear error paths and
   explicit fallback for unsupported host capabilities.
4. Test syntax, links, install inventory, routing, shared instructions,
   dependency/permission constraints, budgets and backwards compatibility.
   Behavioural evaluations use disposable fixtures and opt-in agent
   adapters; judge persisted state and transcript separately. Include
   fresh-context resume, negative cases, cost and unnecessary questions.
5. Update consumer docs, migrations, version notes and release checks;
   run the repository's validation and relevant tests. Report exact
   outcomes and limits. Never claim behavioural parity from prose checks.
