import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "bun:test";

// The fix loop is an instruction, not a script, so assert the contract: land
// runs with the configured wait, a failed check is fixed on the same pull
// request up to Fix attempts (ADR-028), pm-ship never writes the PM root, and
// a merge continues only an authorised bounded batch through pm-next.

const read = (...parts: string[]) => readFileSync(join(import.meta.dir,"../..", ...parts), "utf8").replace(/\s+/g, " ");
const skill = read("pm-ship", "SKILL.md") + " " + read("pm-ship", "references", "procedure.md");
const workflow = read("pm-setup", "references", "workflow.md");
const commit = read("pm-setup", "references", "commit.md");
const branch = read("pm-setup", "references", "branch.md");

describe("pm-ship land", () => {
  it("runs host.ts land with the Check timeout as the wait", () => {
    expect(skill).toContain("name: pm-ship");
    expect(skill).toContain("bun <this skill>/scripts/host.ts land --wait <Check timeout>");
  });

  it("fixes a failed check in the item's scope, commits, re-checks Done when, and lands again", () => {
    expect(skill).toContain("`checks-failed`");
    expect(skill).toContain("in the item's scope");
    expect(skill).toContain("re-check every `Done when` line");
    expect(skill).toContain("`Fix attempts`");
  });

  it("reopens through pm-revise fix-in-place only when attempts run out or Done when fails (ADR-028)", () => {
    expect(skill).toContain("`pm-revise` (`fix-in-place`)");
    expect(skill).toContain("ADR-028");
  });

  it("leaves PM writes to the controller and gates the next claim on authorised batch scope and successful landing", () => {
    expect(skill).toContain("writes no PM file");
    expect(skill).toContain("`pm-next`");
    expect(skill).toContain("Continue only an authorised bounded batch");
    expect(skill).toContain("checking its remaining scope");
    expect(skill).toContain("successful sync");
    expect(skill).toContain("otherwise stop");
    expect(skill).toContain("Pending checks, manual review, policy blocks and timeouts never trigger another claim.");
  });

  it("supports auto without overriding repository policy or merge authorisation", () => {
    expect(skill).toContain("| `auto` | Authorised autonomous or hybrid landing |");
    expect(skill).toContain("no override of merge policy or scope");
    expect(skill).toContain("If publish is not authorised, report and wait.");
    expect(skill).toContain("If only publishing is authorised, use host.ts open, never land.");
    expect(skill).toContain("If merge is authorised but config says manual, open and stop");
  });

  it("treats Landing Merge: auto as standing authority and returns to the PM branch", () => {
    expect(skill).toContain("`## Landing` `Merge: auto` is standing authority for both publish and merge");
    expect(skill).toContain("do not ask again when invoked after `pm-checkpoint` (`done`)");
    expect(skill).toContain("You are back on the PM branch and synced with no item active");
  });
});

describe("pm-ship rules", () => {
  it("workflow.md rule 11 grants pm-ship its git and host commands, and rule 6 names it", () => {
    expect(workflow).toContain("11. **`pm-ship` is the `finish` stage**");
    for (const command of ["git push -u <remote> <item branch>", "`gh pr`", "`gh run view`", "`az repos pr`", "`az pipelines runs`", "git branch -D <item branch>", "git push <remote> --delete <item branch>"]) {
      expect(workflow).toContain(command);
    }
    expect(workflow).toContain("It never writes the PM root, bypasses a policy, rebases, merges locally, or removes a worktree.");
    expect(workflow).toContain("`pm-ship` runs the commands rule 11 grants.");
  });

  it("commit.md names the pm-ship push and ADR-028's CI fix", () => {
    expect(commit).toContain("PM skills never push; `pm-ship` (rule 11) pushes the item branch.");
    expect(commit).toContain("If CI fails, `pm-ship` fixes it on the same pull request");
    expect(commit).toContain("(ADR-028)");
  });

  it("branch.md rule 5 moves to the PM branch through pm-ship after the merge", () => {
    expect(branch).toContain("Once the host reports the pull request merged, `pm-ship` switches to the PM branch and runs PM sync");
  });
});
