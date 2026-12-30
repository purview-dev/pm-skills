// Check the actual installed bundle, not the agent's cached skill list or lock file.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { capabilities } from "./capabilities.ts";

export const manifestPath = "references/install-manifest.json";
const own = resolve(import.meta.dir, "..");
const localDirs = ["skills", ".agents/skills", ".claude/skills", ".copilot/skills", ".github/skills"];
const homeDirs = localDirs.slice(1);
const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
const isFile = (path:string) => { try { return lstatSync(path).isFile(); } catch { return false; } };
const present = (path:string) => {
  try { lstatSync(path); return true; }
  catch(e) { if(["ENOENT","ENOTDIR"].includes((e as NodeJS.ErrnoException).code??""))return false;throw e; }
};
const linked = (path:string) => present(path) && lstatSync(path).isSymbolicLink();
const manifestVersion = () => Number(readFileSync(join(own,"version.txt"),"utf8").trim());
const skip = (name:string) => [".git","node_modules","__fixtures__",".DS_Store"].includes(name) || /\.test\.[cm]?[jt]sx?$/.test(name);

// Normalize UTF-8 checkout line endings. Binary assets remain byte-exact.
function fileDigest(file:string):string {
  if(lstatSync(file).size>16*1024*1024)throw Error("Installation file exceeds size limit");
  const bytes=readFileSync(file);
  try { return sha(new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes).replace(/\r\n/g,"\n")); }
  catch { return sha(bytes); }
}
export function bundleDigest(folder:string):string {
  const base=realpathSync(folder), entries:[string,string][]=[];
  function walk(dir:string) {
    for(const e of readdirSync(dir,{withFileTypes:true})) {
      if(skip(e.name)) continue;
      const file=join(dir,e.name), path=relative(base,file).replace(/\\/g,"/");
      if(path===manifestPath && folder.replace(/\\/g,"/").endsWith("/pm-setup")) continue;
      if(e.isSymbolicLink()) throw Error(`Unexpected linked file: ${path}`);
      if(e.isDirectory()) walk(file);
      else if(e.isFile()) {if(entries.length>=2000)throw Error("Installation file count exceeds limit"); entries.push([path,fileDigest(file)]);}
      else throw Error(`Unsupported entry: ${path}`);
    }
  }
  walk(base);
  return sha(JSON.stringify(entries.sort(([a],[b])=>a<b?-1:a>b?1:0)));
}
export type Manifest = {version:number; bundles:Record<string,string>};
export function createManifest(skillRoot:string, version:number):Manifest {
  return {version,bundles:Object.fromEntries(capabilities.map(name=>[name,bundleDigest(join(skillRoot,name))]))};
}
export function shippedManifest():Manifest {
  const m=JSON.parse(readFileSync(join(own,manifestPath),"utf8"));
  if(m.version!==manifestVersion() || Object.keys(m.bundles??{}).length!==capabilities.length || capabilities.some(n=>!/^[0-9a-f]{64}$/.test(m.bundles?.[n]??""))) throw Error("Invalid shipped installation manifest");
  return m;
}
export type InstallReport = {scope:"project"|"home"|"none"; directory:string; version:number; expected:number; installed:string[]; missing:string[]; stale:string[]; errors:string[]; ready:boolean; locations?:string[]};
export function inspectInstallation(root:string, manifest=shippedManifest(), home=homedir(), location?:string):InstallReport {
  root=resolve(root);
  const candidates=[...localDirs.map(dir=>({scope:"project" as const,directory:join(root,dir)})),...homeDirs.map(dir=>({scope:"home" as const,directory:join(home,dir)}))];
  const project=candidates.filter(c=>c.scope==="project");
  const presentCandidates=candidates.filter(c=>capabilities.some(name=>present(join(c.directory,name))));
  const local=presentCandidates.filter(c=>c.scope==="project");
  let selected:typeof candidates[number]|undefined, locations:string[]|undefined;
  if(location!==undefined) {
    const requested=resolve(root,location);
    selected=(local.length?project:candidates).find(c=>process.platform==="win32"?c.directory.toLowerCase()===requested.toLowerCase():c.directory===requested);
    if(!selected)throw Error("Location must be a supported project skill directory, or a home skill directory when no project owners exist.");
  } else {
    const pool=local.length?local:presentCandidates;
    selected=pool[0];
    // Separate host installations must not validate one another. Identical
    // junction/symlink views of all owners are one physical installation.
    const groups=new Set<string>();
    for(const c of pool) {
      const signature=JSON.stringify(capabilities.map(name=>{
        const path=join(c.directory,name);
        if(!present(path))return null;
        try { const real=realpathSync(path);return process.platform==="win32"?real.toLowerCase():real; }
        catch {return `unresolved:${path}`;}
      }));
      groups.add(signature);
    }
    if(groups.size>1)locations=pool.map(c=>c.directory);
  }
  const directory=selected?.directory??join(root,".agents/skills");
  const installed:string[]=[],missing:string[]=[],stale:string[]=[],errors:string[]=[];
  if(locations)errors.push(`Multiple distinct skill locations: ${locations.join(", ")}. Select the active host with --directory.`);
  for(const name of capabilities) {
    const folder=join(directory,name);
    if(!isFile(join(folder,"SKILL.md"))) {missing.push(name);continue;}
    try {if(bundleDigest(folder)===manifest.bundles[name]) installed.push(name); else stale.push(name);}
    catch(e) {stale.push(name);errors.push(`${name}: ${String(e)}`);}
  }
  // The manifest is excluded from its own digest but must match the selected bundle.
  try {
    const selectedManifest=JSON.parse(readFileSync(join(directory,"pm-setup",manifestPath),"utf8"));
    if(JSON.stringify(selectedManifest)!==JSON.stringify(manifest)) throw Error("Installation manifest differs from the running release");
  } catch(e) {if(installed.includes("pm-setup")){installed.splice(installed.indexOf("pm-setup"),1);stale.push("pm-setup");errors.push(String(e));}}
  return {scope:selected?.scope??"none",directory,version:manifest.version,expected:capabilities.length,installed,missing,stale,errors,ready:installed.length===capabilities.length&&!locations,...(locations?{locations}:{})};
}
const sourceName=(source:unknown)=>typeof source==="string"?source.replace(/^https:\/\/github\.com\//i,"").replace(/\.git$/i,"").replace(/\/$/,"").toLowerCase():"";
export function repairCandidates(root:string, report:InstallReport):{names:string[];blocked:string[]} {
  if(report.ready)return {names:[],blocked:[]};
  if(report.locations?.length)return {names:[],blocked:["Multiple skill locations; select the active project location before repair."]};
  if(report.scope!=="project"||resolve(report.directory)!==resolve(root,".agents/skills"))return {names:[],blocked:["Repair only the selected project .agents/skills installation; other scopes need an explicit matching installer."]};
  if([join(root,".agents"),report.directory].some(linked))return {names:[],blocked:["The project skill location is linked; inspect its target before repair."]};
  let lock:Record<string,{source?:string}>={};
  try {lock=JSON.parse(readFileSync(join(root,"skills-lock.json"),"utf8")).skills??{};} catch(e) {if(existsSync(join(root,"skills-lock.json")))return {names:[],blocked:["Unreadable skills-lock.json; preserve and inspect it."]};}
  const names:string[]=[],blocked:string[]=[];
  for(const name of [...report.missing,...report.stale]) {
    const folder=join(report.directory,name), entry=lock[name];
    const proven=sourceName(entry?.source)==="purview-dev/pm-skills";
    if(linked(folder))blocked.push(`${name}: linked installation requires manual target review`);
    else if((entry&&!proven)||(present(folder)&&!proven))blocked.push(`${name}: existing installation has unverified provenance`);
    else if(name==="pm-setup" && report.stale.includes(name))blocked.push("pm-setup differs from the running release; inspect existing edits before a complete bundle update");
    else if(present(folder))blocked.push(`${name}: existing contents may include user edits; inspect before replacing`);
    else names.push(name);
  }
  return {names,blocked};
}
export function repairArgs(name:string,version:number):string[] {
  if(!capabilities.includes(name)||!Number.isInteger(version)||version<35)throw Error("Unknown capability or release");
  return ["--bun","skills@1.12.2","add",`https://github.com/purview-dev/pm-skills/tree/v${version}.0.0/skills/${name}`,"--skill",name,"--agent","opencode","--copy","--project","-y","--no-telemetry","--no-gitignore"];
}
if(import.meta.main) {
  const args=process.argv.slice(2);
  try {
    const option=(name:string)=>{const i=args.indexOf(name);if(i<0)return undefined;const value=args[i+1];if(!value||value.startsWith("--"))throw Error(`${name} requires a value`);return value;};
    const root=resolve(option("--root")??"."), location=option("--directory");
    let result=inspectInstallation(root,undefined,undefined,location);
    if(args[0]==="repair"&&!result.ready) {
      const {names,blocked}=repairCandidates(root,result);
      if(blocked.length)throw Error(blocked.join("; "));
      // Explicit repair only: exact capability names, verify against this release, no prune or global changes.
      for(const name of names) {
        const run=spawnSync("bunx",repairArgs(name,result.version),{cwd:root,stdio:"inherit",timeout:180000});
        result=inspectInstallation(root,undefined,undefined,location);
        if(run.status!==0||!result.installed.includes(name))throw Error(`${name}: repair failed; ${JSON.stringify(result)}`);
      }
    }
    console.log(JSON.stringify(result));process.exitCode=result.ready?0:1;
  } catch(e) {console.error(String(e));process.exitCode=1;}
}
