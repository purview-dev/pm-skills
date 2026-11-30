# R-059 pm-setup runs read-only checks on a current install

- Item: R-059 pm-setup runs read-only checks on a current install
- Serves: V1
- ADRs: follows ADR-001 ADRs live in the PM root (accepted); writes none.

## Intent

`pm-setup` Step 4 stops after the plan when the mode is `already current`
and no skills are missing, so Step 5 never runs and its read-only checks
(item 7, the outside ADR folder Note) never surface on a current install.
Separately, `just validate` prints two identical messages when both numbers
on the output's `- Skills: <26 of 26 installed` line drift, so the reader
cannot tell the installed count from the total.

## Goals

- Every mode, including `already current`, prints the read-only checks
  before it stops.
- Each skill-count message from `scripts/skill-counts.ts` names the number
  it is about.

Non-goals: running any write on a current install. Step 5, item 6 (merge
driver) writes, so it stays behind Apply; the gap that a current install
never registers the driver is parked to the inbox.

## Approaches

1. **Read-only checks move to the Step 2 inventory (chosen).** Step 2 gains
   an item for the outside ADR folder and one for the Handoffs skills that
   are not installed (the read-only half of Step 5, item 4). The Step 4 plan
   template gains `- Notes: <the inventory's read-only Notes | none>`, so
   they print in every mode before any stop. One check, one place.
2. **Run Step 5, item 7 before the Step 4 stop.** Smaller diff, but one
   check is then defined in Step 5 and run from Step 4, and the result has
   no line in the plan template.
3. **Do nothing.** The Note stays invisible on every current install.

## Design

- `skills/pm-setup/SKILL.md`
  - Step 2: add item 8 **Outside ADR folder** (the folder list, order, and
    Note text now in Step 5, item 7) and item 9 **Handoffs skills**: when
    `<PM state directory>/config.md` exists, each Handoffs skill that is not
    installed is a Note `Handoffs skill <name> is not installed.`
  - Step 4 plan template: add `- Notes: <Notes from Step 2, items 8 and 9 |
    none>`. The `already current` stop rule says the plan, with its Notes,
    is printed before the stop.
  - Step 5, item 7 keeps the label `**Outside ADR folder (read-only).**`
    (pinned by `scripts/validate.ts:96`) and its `After pm-init` wording,
    and says its Note is the Step 2, item 8 result, carried to the output
    `Note`. Step 5, item 4 reports missing Handoffs skills from Step 2,
    item 9 instead of checking again.
- `scripts/skill-counts.ts`: each count carries a role. The plan line's one
  number is `total`; the output line's numbers are `installed` then
  `total`. Message: `<file>:<line>: skill count <n> (<role>), expected <N>`.
  `scripts/skill-counts.test.ts` expectations change to match, and the
  two-wrong-numbers case expects two distinct messages.
- `just bump prerelease` (a `skills/` change).

## Left to the builder

- Exact wording of the new Step 2 items, within the Note texts above.
- Whether `pm-help`'s diagnosis needs a change (only if it repeats item 7).
