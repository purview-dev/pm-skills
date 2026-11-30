# R-059 pm-setup read-only checks Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `pm-setup` prints the outside ADR folder Note in every mode, including `already current`, and each skill-count message from `just validate` names the number it is about.

**Architecture:** The read-only check moves from Step 5 (behind Apply) to the Step 2 inventory and gets a `- Note:` line in the Step 4 plan template. `skillCountDrift` tags each captured number with a role (`installed` or `total`).

**Tech Stack:** Markdown skill files, Bun + TypeScript (`bun:test`).

**Spec:** `docs/superpowers/specs/2026-11-30-r-059-pm-setup-read-only-checks-design.md`

## Global Constraints

- ADR-001 ADRs live in the PM root (accepted): the Note points to `pm-adr import <folder>` into `<PM state directory>/decisions/`; nothing is copied by `pm-setup`.
- The label `**Outside ADR folder (read-only).**` and the text `After pm-init, run pm-adr import <folder>` stay in `skills/pm-setup/SKILL.md` (`scripts/validate.ts:96`).
- A `skills/` change: `just bump prerelease` before the branch is finished.
- Principles: none (no `planning/ENGINEERING.md`).

## Review Focus

- A CRLF `SKILL.md` still reports the right line and role (existing CRLF test, updated to the new message).
- Both output numbers wrong gives two different messages (`installed`, then `total`).
- A repository with no outside ADR folder prints `- Note: none` in the plan, not an empty line.
- A repository with both `docs/adr/` and `docs/decisions/` names only `docs/adr/` (order kept from today's item 7).
- `pm-help` text that refers to "Step 5, item 7" would go stale; grep and fix any such reference.

---

### Task 1: Skill-count messages name their number

**Files:**

- Modify: `scripts/skill-counts.ts`
- Test: `scripts/skill-counts.test.ts`

**Interfaces:**

- Produces: `skillCountDrift(file: string, text: string, expected: number): string[]` (unchanged signature). Message: `` `${file}:${line}: skill count ${n} (${role}), expected ${expected}` `` with `role` `"installed" | "total"`.

- [x] **Step 1: Update the tests.** Change every expected count message to the new form: line 18 `skill count 25 (installed), expected 26`; line 24 and line 53 `skill count 25 (total), expected 26`; the "reports each wrong number" case expects `["pm-setup/SKILL.md:2: skill count 27 (installed), expected 26", "pm-setup/SKILL.md:2: skill count 27 (total), expected 26"]` and is renamed `names the installed count and the total`.
- [x] **Step 2: Run** `bun test scripts/skill-counts.test.ts`. Expected: 4 FAIL.
- [x] **Step 3: Implement.** Give each `countLines` entry a `roles` array (`["total"]` for the plan line, `["installed", "total"]` for the output line) and use `roles[i]` in the message. Update the header comment to say which number is which.
- [x] **Step 4: Run** `bun test scripts/skill-counts.test.ts`. Expected: 8 pass, 0 fail.
- [x] **Step 5: Commit** `fix(validate): name the installed count or the total (R-059)`.

### Task 2: pm-setup prints the outside ADR Note before any stop

**Files:**

- Modify: `skills/pm-setup/SKILL.md` (Step 2, Step 4 template and rules, Step 5 item 7, Output)
- Modify: `scripts/validate.ts:94-98`

- [x] **Step 1: Add the validate pin.** In `scripts/validate.ts` after line 98: fail with `skills/pm-setup/SKILL.md: the plan has no outside ADR Note line` when `setupSkill` lacks `- Note: <Existing ADRs in <folder>`. Update the comment to `(R-057, R-059)`.
- [x] **Step 2: Run** `just validate`. Expected: FAIL with that message.
- [x] **Step 3: Move the check.** Cut Step 5, item 7 and add it as Step 2, item 8, same label and Note texts; it says it records the Note rather than adding it to the output. Step 4 template: add `- Note: <Existing ADRs in <folder>. Run pm-adr import <folder> to bring them in. | Existing ADRs in <folder>. After pm-init, run pm-adr import <folder> to bring them in. | none>` after `Active item fields`. Change the stop rule to `If the mode is "already current" and no skills are missing, stop after showing the plan; its Note line is the read-only check result.` The Output `Note` line says it is the Step 2, item 8 result. Grep `skills/` and `scripts/` for `Step 5, item 7` and fix any reference.
- [x] **Step 4: Run** `just validate` and `bunx markdownlint-cli2 skills/pm-setup/SKILL.md`. Expected: both pass.
- [x] **Step 5: Commit** `fix(pm-setup): show read-only checks on a current install (R-059)`.

### Task 3: Bump and verify

- [x] **Step 1: Run** `just bump prerelease`. Expected: `package.json` moves to the next `-pre.N`.
- [x] **Step 2: Run** `just lint-check`. Expected: Markdown, validate, tests, and `pm-lint` all pass.
- [x] **Step 3: Commit** `chore(release): bump prerelease (R-059)`.
- [x] **Step 4: Done when check.** Read `skills/pm-setup/SKILL.md` Step 4: the `already current` stop follows a plan holding the `- Note:` line. `just validate` and `just test` pass.
