import { expect, it } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clearAuthoredSkills } from "./setup-skills";

it("replaces authored skills without deleting unrelated installed skills", () => {
  const root = mkdtempSync(join(tmpdir(), "pm-setup-skills-"));
  try {
    const targets = [join(root, ".agents", "skills"), join(root, ".claude", "skills")];
    for (const target of targets) {
      for (const name of ["pm-setup", "other-skill"]) {
        mkdirSync(join(target, name), { recursive: true });
        writeFileSync(join(target, name, "SKILL.md"), name);
      }
    }
    clearAuthoredSkills(targets, ["pm-setup"]);
    for (const target of targets) {
      expect(existsSync(join(target, "pm-setup"))).toBe(false);
      expect(existsSync(join(target, "other-skill", "SKILL.md"))).toBe(true);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
