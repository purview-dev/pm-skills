import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "bun:test";

// The branch creation is an instruction, not a script, so assert the contract:
// a new item branch never tracks the PM branch, and the Pending pull request
// guard agrees with step 6 about where the next item branch comes from.

const skill = readFileSync(join(import.meta.dir, "..", "SKILL.md"), "utf8").replace(/\s+/g, " ");
const branch = readFileSync(join(import.meta.dir, "..", "..", "pm-setup", "references", "branch.md"), "utf8").replace(/\s+/g, " ");

describe("pm-next branch moves", () => {
  it("creates the item branch with --no-track from the PM base", () => {
    expect(skill).toContain("git switch -c <Item branch> --no-track <PM base>");
    expect(branch).toContain("git switch -c <Item branch> --no-track <PM base>");
  });

  it("unsets a PM upstream left by an older pm-next", () => {
    expect(skill).toContain("git branch --unset-upstream <Item branch>");
    expect(branch).toContain("git branch --unset-upstream <Item branch>");
  });

  it("only explicitly authorised separate work can continue from the PM base while landing waits", () => {
    expect(skill).toContain("an explicitly authorised separate item may continue");
    expect(skill).toContain("a bounded landing run waits for its terminal stage and sync");
    expect(skill).toContain("Do not switch to the PM branch");
    expect(skill).toContain("Step 6 cuts the new item's branch from the **PM base**");
    expect(skill).not.toContain("Pending pull request**: continue from this branch");
  });

  it("auto-lands an unmerged completion under Landing Merge: auto and stops after manual landing", () => {
    expect(skill).toContain("with `## Landing` `Merge: auto`, the finish step is already authorised");
    expect(skill).toContain("resume it automatically (`pm-ship`)");
    expect(skill).toContain("after it lands, stop on the PM branch and do not claim another item unless the user asked to continue");
    expect(skill).toContain("with `Merge: auto`, resume the finish step automatically and wait for the merge and PM sync before retrying the claim");
  });
});
