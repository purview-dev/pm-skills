// Install from this checkout using the real skills CLI; never touch developer installs.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { capabilities } from "../skills/pm-setup/scripts/capabilities.ts";
import { inspectInstallation, shippedManifest } from "../skills/pm-setup/scripts/install.ts";
const source=resolve(import.meta.dir,"..");
const consumer=mkdtempSync(join(tmpdir(),"pm-install-smoke-"));
const cli=process.argv[2]; // optional local CLI entry for offline maintainer verification
try {
  const run=(names:string[],from=source)=>{
    const args=["add",from,"--skill",...names,"--agent","opencode","--copy","--project","-y","--no-telemetry","--no-gitignore"];
    const r=spawnSync(cli?"bun":"bunx",cli?[resolve(cli),...args]:["--bun","skills@1.12.2",...args],{cwd:consumer,stdio:"inherit",timeout:180000});
    if(r.status!==0)throw Error(`Installer failed: ${r.status} ${r.error??""}`);
  };
  const check=()=>inspectInstallation(consumer,shippedManifest(),join(consumer,"unused-home"));
  run(capabilities);
  if(!check().ready)throw Error(`Initial installation failed: ${JSON.stringify(check())}`);
  mkdirSync(join(consumer,"planning"));
  const now="- Status: active\n- Item: R-036 Project docs site\n- Stage: execute\n- Plan: docs/plans/R-036-project-docs-site.md\n";
  writeFileSync(join(consumer,"planning/NOW.md"),now);
  // Reproduce the two-owner consumer failure, then reinstall just those owners.
  for(const name of ["pm-docs","pm-session"])rmSync(join(consumer,".agents/skills",name),{recursive:true});
  if(check().ready||check().missing.length!==2)throw Error("Partial install was not detected");
  for(const name of ["pm-docs","pm-session"])run([name],join(source,"skills",name));
  if(!check().ready)throw Error(`Targeted reinstall failed: ${JSON.stringify(check())}`);
  if(readFileSync(join(consumer,"planning/NOW.md"),"utf8")!==now)throw Error("Installation touched the active workflow");
  console.log("Real CLI install and targeted two-owner recovery: 16/16 current; execute checkpoint untouched.");
} finally {rmSync(consumer,{recursive:true,force:true});}
