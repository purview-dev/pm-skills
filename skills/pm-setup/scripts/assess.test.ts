import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { execFileSync } from "node:child_process";
import { assess, expectedBlock, managedBlock, sectionState } from "./assess.ts";
const reference=readFileSync(join(import.meta.dir,"../references/AGENTS-section.md"),"utf8");
const currentVersion=readFileSync(join(import.meta.dir,"../version.txt"),"utf8").trim();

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

test("blocks unknown ownership, wrong root and newer versions, not dirty files",()=>{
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
    expect(result.issues.filter(i=>i.severity==="blocker").length).toBe(3);
    expect(assess(root,{pmRoot:"other"}).canApply).toBe(false);
  });
});

test("current installation needs no rule or export migration",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",expectedBlock(reference,"planning")+"\n");
    put("planning/config.md",`- Rules version: ${currentVersion}\n`);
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
    put("planning/config.md",`- Rules version: ${currentVersion}\n`);
    commit(git);
    const result=assess(root);
    expect(result.canApply).toBe(false);
    expect(result.issues.some(i=>i.message.includes("Malformed"))).toBe(true);
    expect(result.issues.some(i=>i.message.includes("Partial"))).toBe(true);
  });
});

test("Galley v23 upgrade from an active feature branch preserves staged, unstaged and untracked work",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    const config="- Rules version: 23\n## Handoffs\n| execute | `superpowers:executing-plans` | `docs/plans/` |\n| plan | `my-plan` | `docs/plans/` |\n";
    put("planning/config.md",config);
    const now="- Status: active\n- Item: R-030\n- Stage: execute\n- Session: feat/r-030-studio-preview\n- Owner: agent\n";
    put("planning/NOW.md",now);
    put("planning/planning.json",'{"schemaVersion":6}');
    put("src/component.ts","baseline");
    put("src/test.ts","baseline");
    put("package.json",'{"name":"galley"}');
    commit(git);
    git("switch","-c","feat/r-030-studio-preview");
    put("src/component.ts","in progress");
    put("src/test.ts","staged test");
    git("add","src/test.ts");
    put("src/test.ts","unstaged test");
    put("src/Shared/new.ts","untracked");
    put("package.json",'{"name":"galley","version":"1.0.0"}');
    put("planning/STACK.md","### R-001 Suspended");
    put("planning/PAUSE.md","- Session: feat/r-old");
    put("planning/specification/DISCOVERY.md","- Status: paused\n- Session: feat/r-old\n- Question ID: Q-001");
    put("AGENTS.md",marker()+"Custom instructions\n");
    const before=[git("status","--porcelain=v1","-uall"),git("diff"),git("diff","--cached"),git("rev-parse","HEAD")];
    const result=assess(root);
    expect(result.canApply).toBe(true);
    expect(result.branch).toBe("feat/r-030-studio-preview");
    expect(result.activeSession).toBe("feat/r-030-studio-preview");
    expect(result.dirtyTargets).toEqual(["AGENTS.md"]);
    expect(result.dirtyPaths).toContain("src/Shared/new.ts");
    expect(result.legacyHandoffs).toEqual([{stage:"execute",current:"superpowers:executing-plans",replacement:"pm-execute",output:"`docs/plans/`"}]);
    expect(result.customHandoffs).toEqual([{stage:"plan",skill:"my-plan"}]);
    expect([git("status","--porcelain=v1","-uall"),git("diff"),git("diff","--cached"),git("rev-parse","HEAD")]).toEqual(before);
    expect(readFileSync(join(root,"planning/NOW.md"),"utf8")).toBe(now);
    expect(readFileSync(join(root,"planning/config.md"),"utf8")).toBe(config);
  });
});

test("foreign active delivery or discovery claims are blockers; owned discovery is resumable",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 23\n");
    put("planning/NOW.md","- Status: active\n- Session: feat/other\n");
    put("planning/specification/DISCOVERY.md","- Status: active\n- Session: feat/other\n- Question ID: Q-001\n");
    commit(git);
    expect(assess(root).issues.filter(i=>i.severity==="blocker").length).toBe(2);
    put("planning/NOW.md",idle);
    put("planning/specification/DISCOVERY.md","- Status: active\n- Session: main\n- Question ID: Q-001\n");
    expect(assess(root).canApply).toBe(true);
  });
});

test("blank session fields never consume following lines or claim ownership",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md",`- Rules version: ${currentVersion}\n`);
    put("planning/NOW.md","- Status: idle\n- Session:\n- Stage:\n");
    commit(git);
    expect(assess(root).activeSession).toBeNull();
    put("planning/NOW.md","- Status: active\n- Session: \nmain\n");
    let result=assess(root);
    expect(result.activeSession).toBeNull();
    expect(result.canApply).toBe(false);
    put("planning/NOW.md",idle);
    put("planning/specification/DISCOVERY.md","- Status: active\n- Session:\nmain\n");
    result=assess(root);
    expect(result.issues.some(i=>i.severity==="blocker" && i.path.endsWith("DISCOVERY.md"))).toBe(true);
  });
});

test("in-progress Git operations and detached HEAD cannot apply",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 23\n");
    put("planning/NOW.md",idle);
    commit(git);
    put(".git/MERGE_HEAD",git("rev-parse","HEAD")+"\n");
    expect(assess(root).issues.some(i=>i.severity==="blocker" && i.message.includes("MERGE_HEAD"))).toBe(true);
    rmSync(join(root,".git/MERGE_HEAD"));
    git("switch","--detach");
    expect(assess(root).canApply).toBe(false);
  });
});

test("renamed dirty migration targets are identified without changing the index",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 23\n");
    put("planning/NOW.md",idle);
    commit(git);
    git("mv","AGENTS.md","old-agents.md");
    const staged=git("diff","--cached");
    const result=assess(root);
    expect(result.canApply).toBe(true);
    expect(result.dirtyTargets).toContain("AGENTS.md");
    expect(result.dirtyPaths).toContain("old-agents.md");
    expect(git("diff","--cached")).toBe(staged);
  });
});

test("linked worktree remains read-only; active dirty main branch can apply",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 23\n");
    put("planning/NOW.md","- Status: active\n- Session: main\n");
    commit(git);
    put("README.md","dirty main");
    const linked=mkdtempSync(join(tmpdir(),"pm-assess-linked-"));
    try {
      git("worktree","add","-b","feat/linked",linked);
      expect(assess(root).canApply).toBe(true);
      const result=assess(linked);
      expect(result.canApply).toBe(false);
      expect(result.issues.some(i=>i.severity==="blocker" && i.message.includes("not the main worktree"))).toBe(true);
    } finally {
      git("worktree","remove",linked);
      rmSync(linked,{recursive:true,force:true});
    }
  });
});

test("real unmerged index entries are blockers even if unrelated to migration",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md","- Rules version: 23\n");
    put("planning/NOW.md",idle);
    commit(git);
    git("switch","-c","conflict");
    put("README.md","other branch");
    commit(git);
    git("switch","main");
    put("README.md","main branch");
    commit(git);
    try { git("merge","conflict"); } catch {}
    const result=assess(root);
    expect(result.canApply).toBe(false);
    expect(result.issues.some(i=>i.severity==="blocker" && i.message.includes("Unmerged index"))).toBe(true);
  });
});

test("same-version drift is a refresh, not a version upgrade; dirty managed edits need approval",()=>{
  fixture((root,put,git)=>{
    const old=marker();
    put("AGENTS.md",old);
    put("planning/config.md",`- Rules version: ${currentVersion}\n`);
    put("planning/NOW.md",idle);
    commit(git);
    put("skills-lock.json","unrelated");
    put("AGENTS.md","# Personal notes\n"+old);
    let result=assess(root);
    expect(result.section).toBe("refresh");
    expect(result.proposals.some(p=>p.action.includes("same-version"))).toBe(true);
    expect(result.proposals.some(p=>p.path==="planning/config.md")).toBe(false);
    put("AGENTS.md",old.replace("<!-- pm-skills:end -->","Custom managed edit\n<!-- pm-skills:end -->"));
    result=assess(root);
    expect(result.section).toBe("overlap");
    expect(result.issues.some(i=>i.message.includes("specific approval"))).toBe(true);
    expect(readFileSync(join(root,"skills-lock.json"),"utf8")).toBe("unrelated");
  });
});
test("managed comparison preserves root and ignores line ending/BOM differences",()=>{
  const expected=expectedBlock(reference,"custom/planning/");
  expect(managedBlock(expected)?.includes("custom/planning/")).toBe(true);
  expect(sectionState("\uFEFF# Outside\r\n"+expected.replace(/\n/g,"\r\n"),reference,"custom/planning")).toBe("current");
  expect(sectionState(marker(),reference,"planning")).toBe("refresh");
});

test("retired alias inventory reports only proven project installs as confirmed",()=>{
  fixture((root,put,git)=>{
    put(".agents/skills/pm-next/SKILL.md","# Old next");
    put("skills/pm-bug/SKILL.md","# Unknown source");
    put("skills-lock.json",JSON.stringify({skills:{"pm-next":{source:"purview-dev/pm-skills"},"pm-bug":{source:"different/repository"}}}));
    commit(git);
    const result=assess(root,{home:join(root,"unused")});
    expect(result.skillInventory.retired).toEqual([
      {name:"pm-bug",owner:"pm-roadmap",scope:"project",locations:["skills/pm-bug"],confirmedSource:false},
      {name:"pm-next",owner:"pm-session",scope:"project",locations:[".agents/skills/pm-next"],confirmedSource:true}
    ]);
    expect(git("status","--porcelain")).toBe("");
  });
});
test("assessment reports ambiguous host locations instead of hiding the diagnosis",()=>{
  fixture((root,put,git)=>{
    put("AGENTS.md",marker());
    put("planning/config.md",`- Rules version: ${currentVersion}\n`);
    put("planning/NOW.md",idle);
    put(".agents/skills/pm-docs/SKILL.md","# Project owner");
    put(".claude/skills/pm-session/SKILL.md","# Other host owner");
    commit(git);
    const result=assess(root,{home:join(root,"unused")});
    expect(result.skillInventory.ready).toBe(false);
    expect(result.skillInventory.locations).toHaveLength(2);
    expect(result.skillInventory.errors.join(" ")).toContain("Multiple distinct skill locations");
    expect(result.issues.some(i=>i.message.includes("Multiple distinct skill locations"))).toBe(true);
    const selected=assess(root,{home:join(root,"unused"),location:".agents/skills"});
    expect(selected.skillInventory.locations).toEqual([]);
    expect(selected.skillInventory.directory).toBe(join(root,".agents/skills"));
    expect(selected.skillInventory.errors.join(" ")).not.toContain("Multiple distinct skill locations");
  });
});
