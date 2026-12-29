import { expect, test } from "bun:test";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { aliases, capabilities, capabilityFor, capabilityPath } from "./capabilities.ts";

test("sixteen discoverable capability manifests; every retired operation routes exactly once", () => {
  const root=join(import.meta.dir,"../..");
  expect(capabilities.length).toBe(16);
  expect(aliases.size).toBe(28);
  const shipped=readdirSync(root).filter(name=>name.startsWith("pm-") && existsSync(join(root,name,"SKILL.md")));
  expect(shipped.sort()).toEqual([...capabilities].sort());
  for (const [alias,owner] of aliases) {
    expect(existsSync(join(root,alias,"SKILL.md"))).toBe(false);
    const path=capabilityPath(root,alias,"SKILL.md");
    expect(existsSync(path)).toBe(true);
    expect(readFileSync(path,"utf8")).toContain("**Outcome:**");
    expect(readFileSync(join(root,owner,"SKILL.md"),"utf8")).toContain(`references/${alias}/operation.md`);
    expect(capabilityFor(alias)).toEqual({owner,operation:alias});
  }
  expect(capabilityFor("custom:workflow")).toBeNull();
});
