---
name: pm-accept
description: Use when a user wants to accept delivered functionality or manual acceptance is required by an approved criterion. Conduct conversational testing and persist the results.
---

# pm-accept

Apply the completion contract in `<pm-setup skill>/references/orchestration.md`.

Follow `<pm-setup skill>/references/assurance.md`.

Read the current approved user journeys, criteria and applicable revision.
Only conduct tests authorised by the user; never modify production data
without permission. Distinguish observed results from user judgement.

1. Identify the user role, environment and explicit acceptance scenarios.
   Provide setup or a safe test fixture and the expected behaviour.
2. Present one scenario at a time. Ask the user to interact and describe
   the actual experience. Accept free text and corrections; do not require
   technical terminology or invent approval. A skipped test is unverified.
3. Record expected, actual, outcome (pass, fail, partial, skipped),
   revision, criterion and evidence in the owning item's verification
   report, before advancing. Never mark a partial or skipped result passed.
   Persist unfinished acceptance as a checkpoint so it can resume.
4. Route failures to pm-debug or pm-revise; do not change the agreed
   criterion merely to match implementation. Retest affected scenarios
   following fixes. For a linked product criterion, pm-verify appends the
   corresponding verified evidence only after explicit pass.
5. Report accepted, rejected and outstanding criteria. Do not confuse
   acceptance of a scenario with approval of publication or release.

For a simple direct change, no durable report is needed unless requested;
for tracked work retain the report alongside its verification evidence.
