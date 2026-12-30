import { afterEach, beforeEach, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { capabilities } from "./capabilities.ts";
import { inspectInstallation, repairCandidates, repairArgs, shippedManifest } from "./install.ts";
let root:string,dir:string,home:string;
const source=resolve(import.meta.dir,"../..");
beforeEach(()=>{
  root=mkdtempSync(join(tmpdir(),"pm-install-"));dir=join(root,".agents/skills");home=join(root,"home");mkdirSync(dir,{recursive:true});
  for(const name of capabilities)cpSync(join(source,name),join(dir,name),{recursive:true});
});
afterEach(()=>rmSync(root,{recursive:true,force:true}));
const check=()=>inspectInstallation(root,shippedManifest(),home);
const lock=(source:string)=>writeFileSync(join(root,"skills-lock.json"),JSON.stringify({skills:{"pm-docs":{source},"pm-session":{source}}}));
test("all 16 real bundles and manifest are checked from the selected install",()=>{
  expect(check().ready).toBe(true);expect(check().installed).toEqual(capabilities);
});
test("Galley regression: deleted owners are missing even if lock and home claim them; exact repair candidates",()=>{
  lock("purview-dev/pm-skills");
  cpSync(dir,join(home,".agents/skills"),{recursive:true});
  for(const name of ["pm-docs","pm-session"])rmSync(join(dir,name),{recursive:true});
  const r=check();expect(r.ready).toBe(false);expect(r.missing.sort()).toEqual(["pm-docs","pm-session"]);expect(r.installed).toHaveLength(14);
  expect(repairCandidates(root,r)).toEqual({names:["pm-docs","pm-session"],blocked:[]});
  for(const name of r.missing)cpSync(join(source,name),join(dir,name),{recursive:true});
  expect(check().ready).toBe(true);
});
test("a partial project installation takes precedence over a complete home installation even without pm-setup",()=>{
  cpSync(dir,join(home,".agents/skills"),{recursive:true});
  rmSync(join(dir,"pm-setup"),{recursive:true});
  const r=check();
  expect(r.scope).toBe("project");expect(r.directory).toBe(dir);
  expect(r.missing).toContain("pm-setup");expect(r.ready).toBe(false);
  expect(repairCandidates(root,r)).toEqual({names:["pm-setup"],blocked:[]});
});
test("a damaged project owner without SKILL.md cannot be hidden by a complete home installation",()=>{
  cpSync(dir,join(home,".agents/skills"),{recursive:true});
  for(const name of capabilities)if(name!=="pm-docs")rmSync(join(dir,name),{recursive:true});
  rmSync(join(dir,"pm-docs/SKILL.md"));
  const r=check();
  expect(r.scope).toBe("project");expect(r.directory).toBe(dir);
  expect(r.missing).toContain("pm-docs");expect(r.ready).toBe(false);
});
test("a dangling project owner cannot be hidden by a complete home installation",()=>{
  cpSync(dir,join(home,".agents/skills"),{recursive:true});
  for(const name of capabilities)rmSync(join(dir,name),{recursive:true});
  symlinkSync(join(root,"missing-target"),join(dir,"pm-docs"),process.platform==="win32"?"junction":"dir");
  const r=check();
  expect(r.scope).toBe("project");expect(r.directory).toBe(dir);
  expect(r.missing).toContain("pm-docs");expect(r.ready).toBe(false);
  expect(repairCandidates(root,r).blocked.join(" ")).toContain("linked");
});
test("a complete source tree cannot hide a partial project host installation",()=>{
  cpSync(dir,join(root,"skills"),{recursive:true});
  rmSync(join(dir,"pm-docs"),{recursive:true});
  rmSync(join(dir,"pm-session"),{recursive:true});
  const ambiguous=check();
  expect(ambiguous.ready).toBe(false);
  expect(ambiguous.errors.join(" ")).toContain("Multiple");
  expect(repairCandidates(root,ambiguous).blocked.join(" ")).toContain("location");
  const selected=inspectInstallation(root,shippedManifest(),home,".agents/skills");
  expect(selected.directory).toBe(dir);
  expect(selected.missing.sort()).toEqual(["pm-docs","pm-session"]);
  expect(repairCandidates(root,selected)).toEqual({names:["pm-docs","pm-session"],blocked:[]});
});
test("another host location cannot be used as evidence for the selected host",()=>{
  const other=join(root,".claude/skills");
  mkdirSync(other,{recursive:true});
  cpSync(join(source,"pm-docs"),join(other,"pm-docs"),{recursive:true});
  expect(check().ready).toBe(false);
  expect(inspectInstallation(root,shippedManifest(),home,".agents/skills").ready).toBe(true);
  const partial=inspectInstallation(root,shippedManifest(),home,".claude/skills");
  expect(partial.ready).toBe(false);
  expect(partial.installed).toEqual(["pm-docs"]);
});
test("linked views of the same physical owners do not create false ambiguity",()=>{
  const other=join(root,".claude/skills");mkdirSync(other,{recursive:true});
  for(const name of capabilities)symlinkSync(join(dir,name),join(other,name),process.platform==="win32"?"junction":"dir");
  expect(check().ready).toBe(true);
  expect(check().locations).toBeUndefined();
});
test("home selection cannot override existing project owners",()=>{
  cpSync(dir,join(home,".agents/skills"),{recursive:true});
  for(const name of capabilities)rmSync(join(dir,name),{recursive:true});
  expect(inspectInstallation(root,shippedManifest(),home,join(home,".agents/skills")).ready).toBe(true);
  cpSync(join(source,"pm-docs"),join(dir,"pm-docs"),{recursive:true});
  expect(()=>inspectInstallation(root,shippedManifest(),home,join(home,".agents/skills"))).toThrow();
  expect(()=>inspectInstallation(root,shippedManifest(),home,"../outside")).toThrow();
});
test("a complete home installation is usable when no project owner exists",()=>{
  cpSync(dir,join(home,".agents/skills"),{recursive:true});
  for(const name of capabilities)rmSync(join(dir,name),{recursive:true});
  const r=check();
  expect(r.scope).toBe("home");expect(r.ready).toBe(true);
});
test("a stale pm-setup is not overwritten as a missing capability",()=>{
  writeFileSync(join(root,"skills-lock.json"),JSON.stringify({skills:{"pm-setup":{source:"purview-dev/pm-skills"}}}));
  const file=join(dir,"pm-setup/SKILL.md");
  writeFileSync(file,readFileSync(file,"utf8")+"\nModified.\n");
  const r=check();
  expect(r.stale).toContain("pm-setup");
  expect(repairCandidates(root,r).blocked.join(" ")).toContain("complete bundle");
});
test("a present manifest is insufficient when a routed operation or runtime script disappeared",()=>{
  lock("purview-dev/pm-skills");
  rmSync(join(dir,"pm-session/references/pm-checkpoint/operation.md"));
  rmSync(join(dir,"pm-docs/references/pm-export/scripts/export.ts"));
  const r=check();expect(r.stale.sort()).toEqual(["pm-docs","pm-session"]);expect(r.missing).toEqual([]);expect(r.ready).toBe(false);
});
test("mixed-release content fails without relying on the lock commit; CRLF does not fail",()=>{
  const file=join(dir,"pm-docs/SKILL.md"), original=readFileSync(file,"utf8");
  writeFileSync(file,original.replace(/\r?\n/g,"\r\n"));expect(check().ready).toBe(true);
  writeFileSync(file,original+"\nOld or modified rules.\n");expect(check().stale).toEqual(["pm-docs"]);
});
test("foreign lock provenance prohibits overwrite; repair never prunes",()=>{
  lock("somebody/else");rmSync(join(dir,"pm-docs"),{recursive:true});
  expect(repairCandidates(root,check()).blocked[0]).toContain("unverified provenance");
  expect(repairArgs("pm-docs",35)).toEqual(["--bun","skills@1.12.2","add","https://github.com/purview-dev/pm-skills/tree/v35.0.0/skills/pm-docs","--skill","pm-docs","--agent","opencode","--copy","--project","-y","--no-telemetry","--no-gitignore"]);
  expect(repairArgs("pm-session",36)[3]).toContain("/tree/v36.0.0/");
  expect(()=>repairArgs("pm-export",35)).toThrow();
});
test("repair refuses linked owners even when the lock claims trusted provenance",()=>{
  lock("purview-dev/pm-skills");
  const target=join(root,"foreign-docs");
  cpSync(join(source,"pm-docs"),target,{recursive:true});
  writeFileSync(join(target,"SKILL.md"),readFileSync(join(target,"SKILL.md"),"utf8")+"\nModified.\n");
  rmSync(join(dir,"pm-docs"),{recursive:true});
  symlinkSync(target,join(dir,"pm-docs"),process.platform==="win32"?"junction":"dir");
  const report=check();
  expect(report.stale).toContain("pm-docs");
  expect(repairCandidates(root,report).blocked.join(" ")).toContain("linked");
});
test("repair refuses a linked project skill directory",()=>{
  lock("purview-dev/pm-skills");
  const target=join(root,"foreign-skills");
  cpSync(dir,target,{recursive:true});
  writeFileSync(join(target,"pm-docs","SKILL.md"),"Modified.\n");
  rmSync(dir,{recursive:true});
  symlinkSync(target,dir,process.platform==="win32"?"junction":"dir");
  const report=check();
  expect(report.stale).toContain("pm-docs");
  expect(repairCandidates(root,report).blocked.join(" ")).toContain("linked");
});
test("repair preserves existing stale user content despite a trusted lock",()=>{
  lock("purview-dev/pm-skills");
  const note=join(dir,"pm-docs","user-note.md");
  writeFileSync(note,"User-authored note.\n");
  const report=check();
  expect(report.stale).toContain("pm-docs");
  expect(repairCandidates(root,report).blocked.join(" ")).toContain("existing");
  expect(readFileSync(note,"utf8")).toBe("User-authored note.\n");
});
test("repair preserves an incomplete existing owner directory",()=>{
  lock("purview-dev/pm-skills");
  rmSync(join(dir,"pm-docs","SKILL.md"));
  const report=check();
  expect(report.missing).toContain("pm-docs");
  expect(repairCandidates(root,report).blocked.join(" ")).toContain("existing");
});
