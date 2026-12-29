import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "bun:test";

const read = (...parts: string[]) =>
  readFileSync(join(import.meta.dir,"../..", ...parts), "utf8").replace(/\s+/g, " ");

const orchestration = read("pm-setup", "references", "orchestration.md");
const interaction = read("pm-setup", "references", "interaction.md");
const branch = read("pm-setup", "references", "branch.md");
const recovery = read("pm-setup", "references", "recovery.md");
const configuration = read("pm-setup", "references", "configuration.md");
const upNext = read("pm-status", "references", "pm-up-next", "operation.md");

describe("Landing Merge: auto authority", () => {
  it("is standing authority for the finish step in every interaction mode", () => {
    expect(interaction).toContain("Completion does not authorise push/merge unless `## Landing` sets `Merge: auto`");
    expect(interaction).toContain("standing authority for the finish step in every interaction mode");
    expect(orchestration).toContain("`## Landing` `Merge: auto` in `config.md` is standing authority for the finish step");
    expect(orchestration).toContain("grants only its configured landing policy");
    expect(configuration).toContain("`Landing` `Merge: auto` is standing authority for the finish step after a verified completion");
  });

  it("returns to the PM branch after merge and keeps manual landing gated", () => {
    expect(branch).toContain("With `## Landing` `Merge: auto`, `pm-checkpoint` (`done`) invokes the finish step automatically");
    expect(recovery).toContain("`Landing` `Merge: auto` already authorises it, `Merge: manual` needs explicit authorisation");
    expect(configuration).toContain("`Merge: manual` (the default) leaves push, publish, and merge to the requested scope and interaction mode");
  });
});

describe("pm-up-next is the what's next command", () => {
  it("reports the landing state and one plain-language next step", () => {
    expect(upNext).toContain("what's next");
    expect(upNext).toContain("finish a completion or pull request waiting to land on the current branch");
    expect(upNext).toContain("With `Merge: auto`, the step is landing automatically");
    expect(upNext).toContain("## Next - <The one next step in plain language, with its observable check; omit if none>");
  });
});
