# Specification assurance

Choose the lightest workflow that addresses the risks. Direct fixes and
disposable spikes need not initialise planning. Product discovery may
continue independently of delivery.

## Product integrity

Use pm-specify for requirements, dependencies, acceptance criteria and
delivery links. Use pm-analyse to check semantics; the product tool reports
deterministic structural findings, coverage, next requirement ID and
transitive impact. Revise approved wording explicitly and preserve earlier
evidence. A requirement or transitive prerequisite change invalidates its
old fingerprint; earlier evidence remains historical.

## Delivery

Use pm-design and pm-plan to connect requirements to verifiable tasks.
Choose appropriate testing techniques, including property-based tests for
invariants. Use pm-debug for root-cause investigations and pm-verify for a
separate verification pass with actual evidence. For manual criteria use
pm-accept, one scenario at a time. Independent reviewers and parallel task
workers are optional and require permission; the owner retains responsibility.

The gate checks linked criteria against recorded current evidence before
completion. The gate cannot establish whether a claimed test was truly run;
the reviewer must observe evidence. Merge is not release. Release evidence
requires a real released version.

## Visibility

Run pm-export to write schema 7. The docs site renders requirements,
dependencies, coverage, history and evidence at Plan → Product specification.
Schema 6 sites can be upgraded; older exports have no product book.

Run the opt-in behavioural evaluations in the repository's evaluations/
folder with a chosen local agent adapter to measure real skill behaviour.
No provider or external workflow is required to use pm-skills.

Rules 26 require a revision-bound completion receipt and locally verified
PR head. See [Native engineering lifecycle](Engineering-Lifecycle.md) for
testing, review, delegation, discovery and migration details.
