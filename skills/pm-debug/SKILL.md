---
name: pm-debug
description: Use when a defect, unexpected result, failing test, regression or intermittent failure requires systematic root-cause investigation.
---

# pm-debug

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Follow `<pm-setup skill>/references/assurance.md`.

Preserve user changes and scope. In tracked execution this is a workflow
substep; otherwise use direct work for a small understood defect or pm-bug
for durable capture.

1. Record expected vs actual, minimal reproduction, environment, version,
   relevant logs and frequency. Do not collect unnecessary personal data
   or secrets. Establish a baseline and separate facts from hypotheses.
2. Trace the failing data/control path. Compare a known-good case, inspect
   recent changes, and test one hypothesis at a time. Avoid random edits,
   disabling validation, weakening tests or masking errors.
3. Confirm a root cause with evidence. If unable, state the uncertainty,
   remaining hypotheses and next diagnostic. Do not declare a speculative
   fix complete.
4. Establish a regression check that fails for the original reason when
   practical. Implement the smallest correction; use pm-revise if the
   approved requirement or material design needs changing.
   Use pm-test to observe the regression check before and after correction.
5. Verify the original reproduction, relevant boundaries and regressions.
   For intermittent issues, record repetition count and conditions; a
   single successful run is not sufficient evidence of absence.
6. Record root cause, fix, verification and any follow-up. Return to the
   invoking workflow; do not create a separate roadmap for every bug.
