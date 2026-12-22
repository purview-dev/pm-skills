import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { assess } from "./assess.ts";

function fixture(run: (root: string, put: (path: string, content: string) => void, git: (...args: string[]) => string) => void) {
  const root = mkdtempSync(join(tmpdir(), "pm-assess-"));
  const git = (...args: string[]) => execFileSync("git", ["-C",root,...args], {encoding:"utf8"}).trim();
  const put = (path: string, content: string) => {
    const file = join(root,path);
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,content);
  };
  try {
    git("init","-q","-b","main");
    git("config","user.name","Migration test");
    git("config","user.email","migration@example.invalid");
    git("config","commit.gpgsign","false");
    put("README.md","# Test");
    git("add","."); git("commit","-qm","baseline");
    run(root,put,git);
  } finally { rmSync(root,{recursive:true,force:true}); }
}
const marker = (path = "planning") => `<!-- pm-skills:start -->\n- PM state directory: \`${path}/\`\n<!-- pm-skills:end -->\n`;
const idle = "- Status: idle\n<!--\n- Status: active\n-->\n";
function commit(git: (...args:string[])=>string) { git("add","."); git("commit","-qm","fixture"); }

test("inventory proposes only legacy default replacements, preserves paths, and never writes", () => {
  fixture((root,put,git)=>{
    put("AGENTS.md",marker("work"));
    const config = "# Config\n- Rules version: 24\n## Handoffs\n| design | `superpowers:brainstorming` | `custom/specs/` |\n| plan | `my-plan` | `custom/plans/` |\n";
    put("work/config.md",config);
    put("work/NOW.md",idle);
    put("work/STACK.md","<!--\n### R-007 Example\n-->\n");
    put("work/planning.json",'{"schemaVersion":6}');
    put("docs/superpowers/specs/one.md","# Legacy");
    commit(git);
    const head=git("rev-parse","HEAD");
    const result=assess(root,{home:join(root,"unused")});
    expect(result.canApply).toBe(true);
    expect(result.pmRoot).toBe("work");
    expect(result.installedRules).toBe(24);
    expect(result.schemaVersion).toBe(6);
    expect(result.legacyHandoffs).toEqual([{stage:"design",current:"superpowers:brainstorming",replacement:"pm-design",output:"`custom/specs/`"}]);
    expect(result.customHandoffs).toEqual([{stage:"plan",skill:"my-plan"}]);
    expect(result.proposals.some(p=>p.path==="work/planning.schema.json")).toBe(true);
    expect(readFileSync(join(root,"work/config.md"),"utf8")).toBe(config);
    expect(git("status","--porcelain")).toBe("");
    expect(git("rev-parse","HEAD")).toBe(head);
  });
});

test("detects common layouts and explicit sources without following links", () => {
  fixture((root,put,git)=>{
    put(".specify/memory/constitution.md","private source");
    put("specs/001/spec.md","private source");
    put("openspec/specs/food/spec.md","private source");
    put("Galley/01.md","private source");
    if (process.platform!=="win32") symlinkSync(join(root,"Galley"),join(root,"linked"),"dir");
    commit(git);
    const result=assess(root,{sources:["Galley","../outside",...(process.platform==="win32"?[]:["linked"])]});
    expect(result.canApply).toBe(false);
    expect(result.artifacts.map(a=>a.kind)).toEqual(["spec-kit-metadata","spec-kit-features","openspec-current","explicit-source"]);
    expect(result.artifacts.every(a=>a.count===1)).toBe(true);
    expect(JSON.stringify(result).includes("private source")).toBe(false);
    expect(git("status","--porcelain")).toBe("");
  });
});

test("blocks active work, dirty state, wrong root and newer versions",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 99\n");
    put("planning/NOW.md","- Status: active\n");
    put("planning/STACK.md","### R-001 Active\n");
    put("planning/planning.json",'{"schemaVersion":99}');
    commit(git);
    put("README.md","dirty");
    const result=assess(root);
    expect(result.canApply).toBe(false);
    expect(result.dirty).toBe(true);
    expect(result.issues.filter(i=>i.severity==="blocker").length).toBe(5);
    expect(assess(root,{pmRoot:"other"}).canApply).toBe(false);
  });
});

test("current installation needs no rule or export migration",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 26\n");
    put("planning/NOW.md",idle);
    put("planning/planning.json",'{"schemaVersion":7}');
    commit(git);
    const result=assess(root);
    expect(result.canApply).toBe(true);
    expect(result.proposals).toEqual([]);
    expect(result.legacyHandoffs).toEqual([]);
    expect(git("status","--porcelain")).toBe("");
  });
});

test("malformed instructions and partially initialized state are blockers",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker()+marker());
    put("planning/config.md","- Rules version: 26\n");
    commit(git);
    const result=assess(root);
    expect(result.canApply).toBe(false);
    expect(result.issues.some(i=>i.message.includes("Malformed"))).toBe(true);
    expect(result.issues.some(i=>i.message.includes("Partial"))).toBe(true);
  });
});
