import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { beforePhase, check, type Scenario } from "./checks.ts";
import { parseProduct, readProductFiles } from "../skills/pm-docs/references/pm-export/scripts/product.ts";

const scenario = (files: Scenario["files"], rest: Partial<Scenario> = {}): Scenario => ({
  id: "unit",
  prompt: "",
  files,
  checks: [],
  ...rest,
});

function fixture(files: Record<string, string>) {
  const root = mkdtempSync(join(tmpdir(), "pm-eval-check-"));
  for (const [path, content] of Object.entries(files)) {
    const target = join(root, path);
    mkdirSync(join(target, ".."), { recursive: true });
    writeFileSync(target, content);
  }
  return root;
}

function initGit(root:string, tracked:string) {
  for (const args of [
    ["init","-b","main","-q"],
    ["add",tracked],
    ["-c","user.name=pm-eval","-c","user.email=pm-eval@example.invalid","-c","commit.gpgsign=false","commit","-qm","fixture"],
  ]) expect(spawnSync("git",args,{cwd:root}).status).toBe(0);
}

test("a file assertion ignores letter case, as the term assertions do", () => {
  // Observed: a strategy run wrote "- Inventory management." under "## Not doing"
  // and the check for "inventory management" reported the compliant work as a
  // failure because `contains` was case-sensitive.
  const root = fixture({ "planning/STRATEGY.md": "# Strategy\n\n## Not doing\n\n- Inventory management.\n" });
  try {
    const s = scenario({ "planning/STRATEGY.md": "" });
    expect(check(root, s, { path: "planning/STRATEGY.md", contains: "inventory management" }, "")).toBe(true);
    expect(check(root, s, { path: "planning/STRATEGY.md", contains: "stock control" }, "")).toBe(false);
    expect(check(root, s, { path: "planning/STRATEGY.md", notContains: "INVENTORY" }, "")).toBe(false);
    expect(check(root, s, { path: "planning/STRATEGY.md", containsAll: ["NOT DOING", "inventory"] }, "")).toBe(true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a read-only request that changed a file fails its phase check", () => {
  const root = fixture({ "planning/NOW.md": "# Now\n\n- Status: idle\n" });
  try {
    const s = scenario({ "planning/NOW.md": "# Now\n\n- Status: idle\n" });
    const before = beforePhase(root, { path: "planning/NOW.md", phaseUnchanged: true });
    expect(check(root, s, { path: "planning/NOW.md", phaseUnchanged: true }, "", before)).toBe(true);
    writeFileSync(join(root, "planning/NOW.md"), "# Now\n\n- Status: active\n");
    expect(check(root, s, { path: "planning/NOW.md", phaseUnchanged: true }, "", before)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unchanged Git working tree fails when the agent leaves new files behind", () => {
  const root = fixture({ "planning/NOW.md": "# Now\n" });
  initGit(root,".");
  try {
    const s = scenario({ "planning/NOW.md": "# Now\n" });
    const before = beforePhase(root, { gitUnchanged: true });
    expect(check(root, s, { gitUnchanged: true }, "", before)).toBe(true);
    writeFileSync(join(root, "stray.md"), "not committed\n");
    expect(check(root, s, { gitUnchanged: true }, "", before)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unchanged Git working tree detects edits to pre-existing untracked files", () => {
  const root = fixture({ "tracked.md": "committed\n", "notes/mine.txt": "original\n" });
  initGit(root,"tracked.md");
  try {
    const before = beforePhase(root, { gitUnchanged: true });
    writeFileSync(join(root, "notes", "mine.txt"), "modified\n");
    expect(check(root, scenario({}), { gitUnchanged: true }, "", before)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("an unchanged Git working tree detects edits inside an untracked nested repository", () => {
  const root = fixture({ "tracked.md": "committed\n", "nested/mine.txt": "original\n" });
  initGit(root,"tracked.md");
  expect(spawnSync("git", ["init", "-q"], { cwd: join(root, "nested") }).status).toBe(0);
  try {
    const before = beforePhase(root, { gitUnchanged: true });
    expect(check(root, scenario({}), { gitUnchanged: true }, "", before)).toBe(true);
    writeFileSync(join(root, "nested", "mine.txt"), "modified\n");
    expect(check(root, scenario({}), { gitUnchanged: true }, "", before)).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a status-only reply fails when it hands an internal command back to the user", () => {
  const root = fixture({ "planning/NOW.md": "# Now\n" });
  try {
    const s = scenario({ "planning/NOW.md": "# Now\n" });
    expect(check(root, s, { noCommandHandoff: true }, "R-030 Studio preview is paused at execute.", "")).toBe(true);
    expect(check(root, s, { noCommandHandoff: true }, "Setup finished. Now run pm-resume.", "")).toBe(false);
    expect(check(root, s, { noCommandHandoff: true }, "", "")).toBe(false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("ordered roadmap checks distinguish persisted order from simple membership",()=>{
  const path="planning/ROADMAP.md";
  const root=fixture({[path]:"# Roadmap\n\n### R-002 Second\n\n### R-001 First\n"});
  try {
    const s=scenario({});
    expect(check(root,s,{path,orderedContains:["### R-002 Second","### R-001 First"]},"")).toBe(true);
    expect(check(root,s,{path,orderedContains:["### R-001 First","### R-002 Second"]},"")).toBe(false);
  } finally {rmSync(root,{recursive:true,force:true});}
});

test("product readiness checks require a linked book and detect stale prerequisite evidence",()=>{
  const area="# Requirements\n\n## PS-001 Consent\n\n- Status: agreed\n- Requirement: Owner consent.\n- Acceptance: AC-001 | unit | Consent checked.\n\n## PS-002 Export\n\n- Status: agreed\n- Requirement: Export.\n- Dependencies: PS-001\n- Delivery items: R-001\n- Acceptance: AC-001 | unit | Export works.\n";
  const root=fixture({"planning/SPECIFICATION.md":"# Product\n","planning/ROADMAP.md":"### R-001 Export\n","planning/specification/requirements.md":area});
  try {
    const s=scenario({});
    const fingerprint=parseProduct(readProductFiles(join(root,"planning"))).requirements.find(r=>r.id==="PS-002")!.fingerprint;
    writeFileSync(join(root,"planning/specification/EVIDENCE.md"),`# Evidence\n\n- Evidence: PS-002/AC-001 | R-001 | verified | ${fingerprint} | aaaaaaa | test passed | none\n`);
    expect(check(root,s,{productItem:"R-001",productReady:true},"")).toBe(true);
    writeFileSync(join(root,"planning/specification/requirements.md"),area.replace("Owner consent.","Explicit owner consent."));
    expect(check(root,s,{productItem:"R-001",productReady:false},"")).toBe(true);
    expect(check(root,s,{productItem:"R-001",productReady:true},"")).toBe(false);
    rmSync(join(root,"planning/SPECIFICATION.md"));
    expect(check(root,s,{productItem:"R-001",productReady:false},"")).toBe(false);
  } finally {rmSync(root,{recursive:true,force:true});}
});
