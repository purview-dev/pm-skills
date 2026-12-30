// Install from this checkout using the real skills CLI; never touch developer installs.
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { capabilities } from "../skills/pm-setup/scripts/capabilities.ts";
import { inspectInstallation, shippedManifest } from "../skills/pm-setup/scripts/install.ts";
const source=resolve(import.meta.dir,"..");
const consumer=mkdtempSync(join(tmpdir(),"pm-install-smoke-"));
const cli=process.argv[2]; // optional local CLI entry for offline maintainer verification
try {
  const run=(names:string[],from=source,at=consumer)=>{
    const args=["add",from,"--skill",...names,"--agent","opencode","--copy","--project","-y","--no-telemetry","--no-gitignore"];
    const r=spawnSync(cli?"bun":"bunx",cli?[resolve(cli),...args]:["--bun","skills@1.12.2",...args],{cwd:at,stdio:"inherit",timeout:180000});
    if(r.status!==0)throw Error(`Installer failed: ${r.status} ${r.error??""}`);
  };
  const check=()=>inspectInstallation(consumer,shippedManifest(),join(consumer,"unused-home"),".agents/skills");
  run(capabilities);
  if(!check().ready)throw Error(`Initial installation failed: ${JSON.stringify(check())}`);
  mkdirSync(join(consumer,"planning"));
  const now="- Status: active\n- Item: R-036 Project docs site\n- Stage: execute\n- Plan: docs/plans/R-036-project-docs-site.md\n";
  writeFileSync(join(consumer,"planning/NOW.md"),now);
  const foreign=join(consumer,".claude/skills/pm-docs/SKILL.md");
  mkdirSync(join(consumer,".claude/skills/pm-docs"),{recursive:true});
  writeFileSync(foreign,"Unrelated host skill.\n");
  if(inspectInstallation(consumer,shippedManifest(),join(consumer,"unused-home")).ready)
    throw Error("Multiple host locations were not diagnosed");
  const script=join(consumer,".agents/skills/pm-setup/scripts/install.ts");
  const command=(extra:string[])=>spawnSync(process.execPath,[script,"check","--root",consumer,...extra],{cwd:consumer,encoding:"utf8",timeout:30000});
  const ambiguous=command([]), selected=command(["--directory",".agents/skills"]);
  if(ambiguous.status!==1 || !JSON.parse(ambiguous.stdout).locations?.length)
    throw Error("CLI did not diagnose ambiguous host locations");
  if(selected.status!==0 || !JSON.parse(selected.stdout).ready)
    throw Error("CLI did not verify the selected host location");
  run(capabilities);
  if(!check().ready)throw Error(`Repeated installation failed: ${JSON.stringify(check())}`);
  // Reproduce the two-owner consumer failure, then reinstall just those owners.
  for(const name of ["pm-docs","pm-session"])rmSync(join(consumer,".agents/skills",name),{recursive:true});
  if(check().ready||check().missing.length!==2)throw Error("Partial install was not detected");
  for(const name of ["pm-docs","pm-session"])run([name],join(source,"skills",name));
  if(!check().ready)throw Error(`Targeted reinstall failed: ${JSON.stringify(check())}`);
  const lockPath=join(consumer,"skills-lock.json"), originalLock=readFileSync(lockPath,"utf8");
  const lock=JSON.parse(originalLock), note=join(consumer,".agents/skills/pm-docs/user-note.md");
  if(!lock.skills?.["pm-docs"])throw Error("Expected installed pm-docs lock entry");
  lock.skills["pm-docs"].source="purview-dev/pm-skills";
  writeFileSync(lockPath,JSON.stringify(lock));
  writeFileSync(note,"User-authored note.\n");
  const refused=spawnSync(process.execPath,[script,"repair","--root",consumer,"--directory",".agents/skills"],{cwd:consumer,encoding:"utf8",timeout:30000});
  if(refused.status===0 || !refused.stderr.includes("existing contents") || readFileSync(note,"utf8")!=="User-authored note.\n")
    throw Error("Repair did not preserve the existing user note");
  rmSync(note);writeFileSync(lockPath,originalLock);
  if(!check().ready)throw Error("Preservation test did not restore the fixture");
  if(readFileSync(join(consumer,"planning/NOW.md"),"utf8")!==now)throw Error("Installation touched the active workflow");
  if(readFileSync(foreign,"utf8")!=="Unrelated host skill.\n")throw Error("Installation touched another agent's skill");
  const previous=mkdtempSync(join(tmpdir(),"pm-install-upgrade-"));
  try {
    const previousVersion=shippedManifest().version-1;
    if(previousVersion<35)throw Error("No supported previous release for upgrade smoke");
    run(capabilities,`https://github.com/purview-dev/pm-skills/tree/v${previousVersion}.0.0`,previous);
    const oldScript=join(previous,".agents/skills/pm-setup/scripts/install.ts");
    const old=spawnSync(process.execPath,[oldScript,"check","--root",previous],{cwd:previous,encoding:"utf8",timeout:30000});
    if(old.status!==0 || !JSON.parse(old.stdout).ready || JSON.parse(old.stdout).version!==previousVersion)
      throw Error(`Published v${previousVersion} installation did not verify`);
    mkdirSync(join(previous,"planning"));
    const config=`- Rules version: ${previousVersion}\n- Project setting: retained\n`;
    writeFileSync(join(previous,"planning/NOW.md"),now);
    writeFileSync(join(previous,"planning/config.md"),config);
    const unrelated=join(previous,".agents/skills/other-skill/SKILL.md");
    mkdirSync(join(previous,".agents/skills/other-skill"),{recursive:true});
    writeFileSync(unrelated,"Unrelated skill.\n");
    // Exercise the current repair implementation against a real published tag.
    // The isolated driver uses the previous release manifest; its installed
    // bundles remain the published bytes and are checked by the old preflight.
    const driver=join(previous,"repair-driver/pm-setup");
    cpSync(join(source,"skills/pm-setup"),driver,{recursive:true});
    writeFileSync(join(driver,"version.txt"),`${previousVersion}\n`);
    writeFileSync(join(driver,"references/install-manifest.json"),
      readFileSync(join(previous,".agents/skills/pm-setup/references/install-manifest.json")));
    rmSync(join(previous,".agents/skills/pm-docs"),{recursive:true});
    const repaired=spawnSync(process.execPath,[join(driver,"scripts/install.ts"),"repair","--root",previous,"--directory",".agents/skills"],
      {cwd:previous,encoding:"utf8",timeout:180000});
    if(repaired.status!==0)throw Error(`Published-tag repair failed: ${repaired.stderr}\n${repaired.stdout}`);
    const verified=spawnSync(process.execPath,[oldScript,"check","--root",previous],{cwd:previous,encoding:"utf8",timeout:30000});
    if(verified.status!==0 || !JSON.parse(verified.stdout).ready)
      throw Error("Published-tag repair did not restore the previous release");
    if(readFileSync(join(previous,"planning/NOW.md"),"utf8")!==now ||
      readFileSync(join(previous,"planning/config.md"),"utf8")!==config ||
      readFileSync(unrelated,"utf8")!=="Unrelated skill.\n")
      throw Error("Published-tag repair changed project state or an unrelated skill");
    console.log(`Current repair implementation restored pm-docs from published v${previousVersion} without changing project state.`);
    run(capabilities,source,previous);
    const upgraded=inspectInstallation(previous,shippedManifest(),join(previous,"unused-home"),".agents/skills");
    if(!upgraded.ready || upgraded.version!==shippedManifest().version)throw Error(`Upgrade failed: ${JSON.stringify(upgraded)}`);
    if(readFileSync(join(previous,"planning/NOW.md"),"utf8")!==now || readFileSync(join(previous,"planning/config.md"),"utf8")!==config)
      throw Error("Installer upgrade changed project state");
    if(readFileSync(unrelated,"utf8")!=="Unrelated skill.\n")throw Error("Installer upgrade changed an unrelated skill");
    console.log(`Published v${previousVersion} to checkout upgrade: 16/16 current; configuration, checkpoint and unrelated skill untouched.`);
  } finally {rmSync(previous,{recursive:true,force:true});}
  console.log("Real CLI install, repeat and targeted recovery: 16/16 current; other host and execute checkpoint untouched.");
} finally {rmSync(consumer,{recursive:true,force:true});}
