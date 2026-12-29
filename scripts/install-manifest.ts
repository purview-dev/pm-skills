// Refresh the single release-integrity index after skill changes.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createManifest, manifestPath } from "../skills/pm-setup/scripts/install.ts";
const dir=join(import.meta.dir,"../skills");
const path=join(dir,"pm-setup",manifestPath);
const version=Number(readFileSync(join(dir,"pm-setup/version.txt"),"utf8").trim());
const text=JSON.stringify(createManifest(dir,version),null,2)+"\n";
if(process.argv.includes("--check")) {
  if(readFileSync(path,"utf8").replace(/\r\n/g,"\n")!==text) {console.error("Install manifest is stale; run bun scripts/install-manifest.ts"); process.exitCode=1;}
} else {writeFileSync(path,text);console.log(`Installation manifest refreshed for v${version}`);}
