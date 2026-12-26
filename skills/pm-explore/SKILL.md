---
name: pm-explore
description: Use when the user wants a small experiment, prototype, spike, proof of concept, or exploratory build without a full product or delivery specification.
---

# pm-explore

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Optimise for learning and reversibility, not release readiness. A quick
ordinary fix may be done directly; no PM setup or skill ceremony is required.

1. Inspect repository instructions, current changes and existing work. Do
   not interrupt or mutate an active claimed item; ask to pause it if needed.
2. Agree the question the experiment answers, smallest useful artefact,
   time/effort limit, observable success, and what may be changed. If the
   request already settles these, state them and proceed. Clarify risky,
   costly, irreversible or external effects first.
3. Use a reversible location or existing branch as authorised. Do not
   create a roadmap item, branch, worktree, dependency, deployment, or
   production data mutation automatically. Preserve user changes.
4. Build the minimum that tests the hypothesis. Use real evidence and
   representative examples where feasible. Run proportionate tests or
   demonstrate the result; distinguish mock behaviour from validated behaviour.
5. Report outcome, evidence, known shortcuts, limitations and remaining
   questions. If PM is initialised, record significant findings through
   pm-discover or pm-park when the user wants durable follow-up; otherwise
   write a concise experiment note if requested.
6. Ask whether to discard, iterate, or promote. Promotion is explicit:
   use pm-specify for product decisions or pm-shape for a delivery brief.
   Prototype code is not production-ready by default. Do not ship, clean up
   user-owned files, or convert the experiment into a roadmap automatically.

## Output

- Hypothesis and scope
- Result and verification evidence
- Shortcuts and risks
- Next action: discard, iterate, or promote
