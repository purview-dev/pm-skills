import { afterEach, beforeEach, expect, test } from "bun:test";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
  expect(repairArgs("pm-docs",35)).toEqual(["--bun","skills@1.12.2","add","https://github.com/purview-dev/pm-skills/tree/main/skills/pm-docs","--skill","pm-docs","--project","-y","--no-telemetry","--no-gitignore"]);
  expect(()=>repairArgs("pm-export",35)).toThrow();
});
