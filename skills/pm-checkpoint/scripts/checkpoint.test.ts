import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "bun:test";

// A close must not lose the branch review's deferred findings, and the
// Completion record must not overwrite PM state the branch already carries.
// Both are instructions in the skill and the shared commit rules, so the
// contract is asserted here until the steps move into a script.

const skill = readFileSync(join(import.meta.dir, "..", "SKILL.md"), "utf8").replace(/\s+/g, " ");
const done = readFileSync(join(import.meta.dir, "..", "references", "done.md"), "utf8").replace(/\s+/g, " ");
const commit = readFileSync(join(import.meta.dir, "..", "..", "pm-setup", "references", "commit.md"), "utf8").replace(/\s+/g, " ");

describe("pm-checkpoint done", () => {
  it("keeps the close detail in its reference, under the single-file budget", () => {
    expect(skill).toContain("Then read `references/done.md`");
    expect(skill).toContain("deferred review findings");
  });

  it("parks each review's deferred findings before the Completion record", () => {
    expect(done).toContain("Deferred review findings");
    expect(done).toContain("executor's ledger or review output");
    expect(done).toContain("Kind: tech-debt");
    expect(done).toContain("the paths its findings name");
    expect(done).toContain("this item and every item the review names");
    expect(done).toContain("one bullet per finding");
    expect(done).toContain("delete that scratch workspace");
    expect(done).toContain("list every parked path in the output");
  });

  it("says captures in the item's worktree ride the record's commit", () => {
    expect(done).toContain("Captures in the item's worktree are swept into this commit");
  });

  it("applies the record to the branch's own PM state, not a wholesale PM-base copy", () => {
    for (const text of [done, commit]) {
      expect(text).toContain("ahead of the PM base only by its own PM commits");
      expect(text).toContain("PM-base read exists to avoid reverting PM state gained after the branch was cut");
    }
    expect(done).toContain("apply the record to the item branch's current contents");
    expect(commit).toContain("never replace a branch file wholesale with the PM base version");
  });

  it("unsets an item branch's PM upstream before a pop pulls it", () => {
    expect(skill).toContain("git branch --unset-upstream <branch>");
  });

  it("auto-lands a completed item under Landing Merge: auto and stops for manual", () => {
    expect(done).toContain("`Merge: auto` is standing authority to invoke the finish skill automatically in every interaction mode");
    expect(done).toContain("with `Merge: manual` or a missing section");
    expect(done).toContain("`pm-ship` switches to the PM branch, runs PM sync, and deletes the item branch");
    expect(done).toContain("Do not claim another item while landing is incomplete.");
  });
});
