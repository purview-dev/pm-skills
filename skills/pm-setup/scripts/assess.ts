// Read-only migration inventory. No installs, execution of discovered files,
// network, git writes, imports or migration. Paths and counts, not source text.
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { homedir } from "node:os";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { aliases, capabilities } from "./capabilities.ts";
import { inspectInstallation } from "./install.ts";

const own = fileURLToPath(new URL("..", import.meta.url));
const shipped = Number(readFileSync(join(own, "version.txt"), "utf8").trim());
const TARGET_SCHEMA = 7;
const LIMIT = 1200;
const MAX_READ = 2 * 1024 * 1024;
const withoutComments = (text: string) => text.replace(/<!--[^]*?-->/g, "");
export type Issue = { severity: "blocker" | "warning"; path: string; message: string };
type Artifact = { kind: string; path: string; count: number; truncated: boolean };
type Handoff = {stage: string; current: string; replacement: string; output: string};
const native: Record<string, string> = {
  design: "pm-design", plan: "pm-plan", execute: "pm-execute", "execute-fallback": "pm-execute", finish: "pm-ship"
};
// Only exact known legacy default stage/skill pairs are candidates. Custom
// rows, custom output paths and existing design/plan references are preserved.
const legacy: Record<string, string[]> = {
  design: ["superpowers:brainstorming","brainstorming"],
  plan: ["superpowers:writing-plans","writing-plans"],
  execute: ["superpowers:subagent-driven-development","subagent-driven-development","superpowers:executing-plans","executing-plans"],
  "execute-fallback": ["superpowers:executing-plans","executing-plans"],
  finish: ["superpowers:finishing-a-development-branch","finishing-a-development-branch"]
};

// Compare the managed block, not the surrounding user instructions or
// checkout line endings. Legacy marker versions remain visible as drift.
export function managedBlock(text:string):string|null {
  const normalized=text.replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
  return /<!-- pm-skills:start(?: version=\d+)?\s*-->[\s\S]*?<!-- pm-skills:end\s*-->/.exec(normalized)?.[0]??null;
}
export function expectedBlock(reference:string,pmRoot:string):string {
  const block=managedBlock(reference);
  if (!block) throw Error("Shipped managed section missing");
  return block.replace(/<!-- pm-skills:start(?: version=\d+)?\s*-->/,"<!-- pm-skills:start -->")
    .replace(/^- PM state directory: `[^`]+`$/m,()=>`- PM state directory: \`${pmRoot.replace(/\/+$/,"")}/\``);
}
export function sectionState(current:string,reference:string,pmRoot:string,baseline?:string,index?:string) {
  const actual=managedBlock(current), expected=expectedBlock(reference,pmRoot);
  if (actual===expected) return "current";
  if (!actual) return "missing";
  if ((baseline!==undefined && managedBlock(baseline)!==actual) ||
      (index!==undefined && managedBlock(index)!==actual)) return "overlap";
  return "refresh";
}

export function assess(root: string, options: { pmRoot?: string; sources?: string[]; home?: string; location?:string } = {}) {
  root = realpathSync(resolve(root));
  const issues: Issue[] = [];
  const issue = (severity: Issue["severity"], path: string, message: string) => issues.push({severity,path,message});
  const artifacts: Artifact[] = [];
  const proposals: {path: string; action: string}[] = [];
  const safe = (raw: string): string | null => {
    // Reject Windows absolute/UNC paths even when called under Linux.
    if (!raw || isAbsolute(raw) || /^[a-z]:|^[/\\]/i.test(raw) || raw.includes("\\") || raw.split("/").some(s=>s===".." || s===".git") || raw.includes("\0")) return null;
    const full = resolve(root, raw);
    if (full !== root && !full.startsWith(root + sep)) return null;
    if (full === root) return null;
    // Do not follow symlinks or junctions into another repository or home.
    let at = root;
    for (const part of relative(root,full).split(sep)) {
      at = join(at,part);
      try { if (lstatSync(at).isSymbolicLink()) return null; } catch { break; }
    }
    return full;
  };
  const exists = (path: string) => {
    const full = safe(path);
    return full !== null && existsSync(full);
  };
  const read = (path: string, max = MAX_READ): string => {
    const full = safe(path);
    if (!full) { issue("warning",path,"Unsafe or linked path skipped."); return ""; }
    try {
      const st = lstatSync(full);
      if (!st.isFile() || st.size > max) { issue("warning",path,"Not a bounded regular file; skipped."); return ""; }
      return readFileSync(full,"utf8").replace(/^\uFEFF/,"").replace(/\r\n/g,"\n");
    } catch { return ""; }
  };
  const gitRaw = (...args: string[]) => {
    const r = spawnSync("git",["--no-optional-locks","-C",root,...args],{encoding:"utf8",env:{...process.env,GIT_OPTIONAL_LOCKS:"0"},timeout:10000,maxBuffer:2*1024*1024});
    return r.status===0 ? r.stdout : null;
  };
  const git = (...args: string[]) => gitRaw(...args)?.trim() ?? null;
  const branch = git("branch","--show-current");
  const head = git("rev-parse","HEAD");
  const gitRoot = git("rev-parse","--show-toplevel");
  if (gitRoot === null || relative(root,resolve(gitRoot))!=="") issue("blocker",".","Assessment root must be the repository root.");
  if (!head) issue("blocker",".","No committed baseline. Commit an approved baseline before applying a migration.");
  const worktrees = git("worktree","list","--porcelain");
  const first = worktrees?.split("\n").find(l=>l.startsWith("worktree "))?.slice(9);
  if (first && relative(root,resolve(first))!=="") issue("blocker",".","This is not the main worktree; apply only in the main worktree.");
  if (!branch) issue("blocker",".","Detached HEAD or branch unavailable; identify the owning branch before applying.");
  if (!first) issue("blocker",".","Worktree ownership unavailable.");
  for (const state of ["MERGE_HEAD","rebase-merge","rebase-apply","CHERRY_PICK_HEAD","REVERT_HEAD","BISECT_LOG","sequencer"]) {
    const path = git("rev-parse","--git-path",state);
    if (path===null) issue("blocker",".","Git operation state unavailable.");
    else if (existsSync(resolve(root,path))) issue("blocker",".",`Git operation in progress (${state}); resolve it before applying.`);
  }
  const unmerged = gitRaw("ls-files","-u","-z");
  if (unmerged===null || unmerged.length) issue("blocker",".","Unmerged index entries or conflict status unavailable.");
  const dirtyResult = gitRaw("status","--porcelain=v1","-z","--untracked-files=all");
  const dirty = dirtyResult === null ? null : dirtyResult.length > 0;
  if (dirty===null) issue("blocker",".","Working tree status unavailable.");
  else if (dirty) issue("warning",".","Existing work is dirty; preserve index and working files. No clean tree or commit required.");
  const dirtyPaths = new Set<string>();
  if (dirtyResult) {
    const entries = dirtyResult.split("\0");
    for (let i=0;i<entries.length && entries[i];i++) {
      const entry=entries[i];
      dirtyPaths.add(entry.slice(3));
      if (/[RC]/.test(entry.slice(0,2))) dirtyPaths.add(entries[++i]);
    }
  }
  const agentPaths = ["AGENTS.md","CLAUDE.md",".claude/CLAUDE.md"];
  for (const path of agentPaths) if (existsSync(resolve(root,path)) && !safe(path)) issue("blocker",path,"Agent instruction path is unsafe or linked.");
  const agents = agentPaths.filter(exists);
  const roots = new Set<string>();
  const markers: {path:string;version:number|null}[] = [];
  for (const path of agents) {
    const text = read(path);
    const starts = [...text.matchAll(/<!-- pm-skills:start(?: version=(\d+))?\s*-->/g)];
    const ends = [...text.matchAll(/<!-- pm-skills:end\s*-->/g)];
    if (starts.length!==ends.length || starts.length>1 || (starts[0] && ends[0] && starts[0].index!>ends[0].index!)) issue("blocker",path,"Malformed or repeated managed section; reconcile manually.");
    for (const start of starts) markers.push({path,version:start[1]?Number(start[1]):null});
    if (!starts.length && /^## Project management layer/m.test(text)) issue("blocker",path,"Stranded managed section; reconcile manually.");
    for (const m of text.matchAll(/^- PM state directory:\s*`([^`]+)`/gm)) roots.add(m[1].replace(/\/+$/,""));
    // Report categories only; never dump custom instruction content.
    if (/speckit|superpowers|openspec|gsd:|\.kiro\/specs/i.test(text)) issue("warning",path,"External workflow references found; review activation conflicts before using pm-skills.");
  }
  if (markers.length>1) issue("blocker","AGENTS.md","Multiple managed sections; choose a single authoritative instruction file.");
  if (roots.size>1) issue("blocker","AGENTS.md","Agent instructions disagree on the PM root.");
  const recorded = [...roots][0];
  const pmRoot = (options.pmRoot ?? recorded ?? "planning").replace(/\/+$/,"");
  if (options.pmRoot && recorded && pmRoot!==recorded) issue("blocker",pmRoot,"Requested root differs from the recorded PM root; do not move state implicitly.");
  if (!safe(pmRoot)) issue("blocker",pmRoot,"PM root is unsafe, absolute, outside the repository or linked.");
  const cfgPath = pmRoot+"/config.md";
  const nowPath = pmRoot+"/NOW.md";
  const cfg = exists(cfgPath)?withoutComments(read(cfgPath)):"";
  const now = exists(nowPath)?withoutComments(read(nowPath)):"";
  const configuredRoot = /^- PM root:\s*`([^`]+)`/m.exec(cfg)?.[1]?.replace(/\/+$/,"");
  if (configuredRoot && configuredRoot!==pmRoot) issue("blocker",cfgPath,"Configuration disagrees with the PM root.");
  const versionMatches = [...cfg.matchAll(/^- Rules version:\s*(\d+)\s*$/gm)];
  if (versionMatches.length>1) issue("blocker",cfgPath,"Multiple Rules version fields.");
  const rulesVersion = versionMatches[0]?Number(versionMatches[0][1]):markers[0]?.version??null;
  if (rulesVersion!==null && rulesVersion>shipped) issue("blocker",cfgPath,"Installed skills are older than recorded rules; never downgrade implicitly.");
  if (exists(cfgPath)!==exists(nowPath)) issue("blocker",pmRoot,"Partial PM state; recover missing files before initialization.");
  const status = /^- Status:[ \t]*(\S+)/m.exec(now)?.[1]??null;
  const session = (content:string) => /^- Session:[ \t]*([^\r\n]*)/m.exec(content)?.[1]?.trim()||null;
  // A recorded branch is an ownership claim, not a requirement to finish.
  // Do not assume an unknown or foreign session owns this checkout.
  const owned = (claim:string|null) => {
    if (!branch || !claim) return false;
    if (claim===branch) return true;
    const m=/^(.+) \(worktree (.+)\)$/.exec(claim);
    if (!m || m[1]!==branch) return false;
    try { return relative(root,realpathSync(resolve(root,m[2])))===""; } catch { return false; }
  };
  const activeSession = status==="active" ? session(now) : null;
  if (exists(nowPath) && status==="active") {
    if (!owned(activeSession)) issue("blocker",nowPath,"Active item belongs to another or unknown session; coordinate with its owner.");
    else issue("warning",nowPath,"Active item on this branch; upgrade at a safe execution boundary and resume the same item/stage.");
  } else if (exists(nowPath) && status!=="idle") issue("blocker",nowPath,"PM state is unknown; reconcile it before applying.");
  if (exists(pmRoot+"/STACK.md") && /^### R-\d+/m.test(withoutComments(read(pmRoot+"/STACK.md")))) issue("warning",pmRoot+"/STACK.md","Suspended items exist; preserve their checkpoints unchanged.");
  if (exists(pmRoot+"/PAUSE.md")) issue("warning",pmRoot+"/PAUSE.md","Paused session exists; preserve its checkpoint and ownership.");
  const discovery = pmRoot+"/specification/DISCOVERY.md";
  if (exists(discovery)) {
    const content=withoutComments(read(discovery));
    if (/^- Status:\s*active\b/m.test(content)) {
      if (!owned(session(content))) issue("blocker",discovery,"Active discovery belongs to another or unknown session; coordinate with its owner.");
      else issue("warning",discovery,"Active discovery on this branch; preserve journal and open question, then resume.");
    } else if (/^- Status:\s*paused\b/m.test(content)) issue("warning",discovery,"Paused discovery exists; preserve its checkpoint and ownership.");
  }
  if (safe(pmRoot) && git("check-ignore","--",pmRoot)!==null) issue("warning",pmRoot,"PM root is ignored by Git.");
  const handoffs: Handoff[] = [];
  const customHandoffs: {stage:string;skill:string}[] = [];
  const table = /(?:^|\n)## Handoffs\s*\n([\s\S]*?)(?=\n## |$)/.exec(cfg)?.[1]??"";
  for (const row of table.split("\n")) {
    const m = /^\|\s*(design|plan|execute|execute-fallback|finish)\s*\|\s*`([^`]+)`[^|]*\|\s*([^|]+)\|/.exec(row);
    if (!m) continue;
    const [,stage,skill,output] = m;
    if (legacy[stage]?.includes(skill)) handoffs.push({stage,current:skill,replacement:native[stage],output:output.trim()});
    else if (skill!==native[stage]) customHandoffs.push({stage,skill});
  }
  const exportPath = pmRoot+"/planning.json";
  let schemaVersion: number|null = null;
  if (exists(exportPath)) {
    try {
      const v = JSON.parse(read(exportPath)).schemaVersion;
      if (!Number.isInteger(v)) throw Error("invalid");
      schemaVersion=v;
      if (v>TARGET_SCHEMA) issue("blocker",exportPath,"Export is newer than this release; do not overwrite it.");
      else if (v<TARGET_SCHEMA) proposals.push({path:exportPath,action:"Full pm-export write after setup approval; preserve Markdown source and refresh schema."});
    } catch { issue("blocker",exportPath,"Unreadable or invalid export; inspect before regenerating."); }
  }
  // Inventory common, bounded layouts. A directory name is a lead, not a
  // claim that its contents are approved or even that the framework is installed.
  const inventory = (kind:string, path:string) => {
    if (!exists(path)) return;
    const full=safe(path)!;
    let count=0, visited=0, truncated=false;
    const walk=(at:string,depth:number) => {
      if (++visited>LIMIT) { truncated=true; return; }
      const st=lstatSync(at);
      if (st.isSymbolicLink()) return;
      if (st.isFile()) { if (/\.(md|json|ya?ml)$/i.test(at)) count++; return; }
      if (!st.isDirectory()) return;
      if (depth<0) { truncated=true; return; }
      for (const e of readdirSync(at,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))) {
        if (visited>=LIMIT) { truncated=true; break; }
        if (e.isSymbolicLink() || e.name==="node_modules" || e.name===".git") continue;
        walk(join(at,e.name),depth-1);
      }
    };
    try { walk(full,4); artifacts.push({kind,path,count,truncated}); }
    catch { issue("warning",path,"Inventory incomplete; inspect manually."); }
  };
  if (exists(".specify")) { inventory("spec-kit-metadata",".specify"); inventory("spec-kit-features","specs"); }
  else inventory("candidate-specifications","specs");
  inventory("legacy-workflow-designs","docs/superpowers/specs");
  inventory("legacy-workflow-plans","docs/superpowers/plans");
  inventory("native-designs","docs/specs"); inventory("native-plans","docs/plans");
  inventory("openspec-current","openspec/specs"); inventory("openspec-changes","openspec/changes");
  inventory("kiro-specifications",".kiro/specs");
  inventory("gsd-planning",".planning");
  inventory("repository-documentation","docs/requirements"); inventory("repository-documentation","docs/specifications");
  inventory("product-specification",pmRoot+"/specification");
  for (const path of options.sources??[]) {
    if (!safe(path)) issue("blocker",path,"Explicit source must be a repository-relative, non-linked path.");
    else if (!exists(path)) issue("warning",path,"Explicit source not found.");
    else inventory("explicit-source",path);
  }
  const reference=readFileSync(join(own,"references","AGENTS-section.md"),"utf8");
  const expected=capabilities;
  const localRoots=[".agents/skills",".claude/skills",".copilot/skills",".github/skills","skills"];
  const home=options.home??homedir();
  const installation=inspectInstallation(root,undefined,home,options.location);
  const installed=installation.installed, missingSkills=installation.missing;
  const retired: {name:string;owner:string;scope:"project"|"home";locations:string[];confirmedSource:boolean}[]=[];
  let lock: Record<string,{source?:string}> = {};
  try { lock=JSON.parse(read("skills-lock.json")).skills??{}; } catch {}
  for (const [name,owner] of aliases) {
    const local=localRoots.filter(dir=>existsSync(join(root,dir,name,"SKILL.md"))).map(dir=>dir+"/"+name);
    const global=[".agents/skills",".claude/skills",".copilot/skills"].filter(dir=>existsSync(join(home,dir,name,"SKILL.md"))).map(dir=>"~/"+dir+"/"+name);
    const source=(typeof lock?.[name]?.source==="string"?lock[name]!.source!:"").replace(/^https:\/\/github\.com\//i,"").replace(/\.git$/i,"").replace(/\/$/,"").toLowerCase();
    if(local.length)retired.push({name,owner,scope:"project",locations:local,confirmedSource:source==="purview-dev/pm-skills" && !local.includes("skills/"+name)});
    if(global.length)retired.push({name,owner,scope:"home",locations:global,confirmedSource:false});
  }
  if(retired.length) issue("warning",".agents/skills","Retired aliases remain installed; remove only this repository's proven copies in the approved scope using the skills CLI. Unknown/global provenance requires review.");

  if (!installation.ready) issue("warning",".agents/skills",`Physical installation not verified: missing ${missingSkills.join(", ")||"none"}; stale ${installation.stale.join(", ")||"none"}. ${installation.errors.join(" ")} Resolve before recording an upgrade or starting a workflow.`);
  if (!agents.length || !markers.length) proposals.push({path:agents[0]??"AGENTS.md",action:"Run approved pm-setup to install managed instructions."});
  const target=markers[0]?.path;
  const section=target?sectionState(read(target),reference,pmRoot,
    dirtyPaths.has(target)?gitRaw("show",`HEAD:${target}`)??"":undefined,
    dirtyPaths.has(target)?gitRaw("show",`:${target}`)??"":undefined):"missing";
  if (target && section==="overlap") issue("warning",target,"Pre-existing edits inside managed section require specific approval before replacement.");
  if (target && section!=="current") proposals.push({path:target,action:section==="overlap"?
    "Resolve overlapping managed edits before replacing section.":
    rulesVersion===shipped?"Refresh same-version managed section only.":"Replace managed section only; record rules version."});
  if (exists(cfgPath) && rulesVersion!==shipped) proposals.push({path:cfgPath,action:"Update Rules version and review missing setup settings after approval."});
  if (schemaVersion!==null && schemaVersion<TARGET_SCHEMA) proposals.push({path:pmRoot+"/planning.schema.json",action:"Refresh derived schema with a full pm-export write."});
  if (handoffs.length) proposals.push({path:cfgPath,action:"Migrate only listed legacy default handoff rows; keep custom rows and existing output paths."});
  if (!exists(cfgPath)&&!exists(nowPath)) proposals.push({path:pmRoot,action:"Initialize only after the user chooses the PM root and discovery or delivery route."});
  if (artifacts.some(a=>!a.kind.startsWith("native-")&&a.kind!=="product-specification")) proposals.push({path:pmRoot,action:"Review artifact provenance and import selected material additively; do not infer approval or completion."});
  // Known docs-site locations only. Version is a manifest declaration, not
  // proof of an installed version or compatibility of a custom site.
  const sites = ["docs-site/package.json","site/package.json","docs/package.json","package.json"].filter(exists).flatMap(path=>{
    try { const p=JSON.parse(read(path)); const declared=p.dependencies?.["@purview-dev/pm-docs-site"]??p.devDependencies?.["@purview-dev/pm-docs-site"];return typeof declared==="string"?[{path,declared}]:[]; }
    catch { return []; }
  });
  for (const site of sites) if (schemaVersion!==null && schemaVersion<TARGET_SCHEMA) proposals.push({path:site.path,action:"Check docs-site support for schema 7 before upgrading export; use pm-docs-site upgrade if necessary."});
  // Potential write paths, not permission to edit. Even a dirty target can
  // be migrated with an explicitly reviewed patch and exact pre-write snapshot.
  const targets = new Set([...agents,cfgPath,nowPath,exportPath,pmRoot+"/planning.schema.json",".gitattributes","AGENTS.md","CLAUDE.md",...sites.map(site=>site.path)]);
  const dirtyTargets=[...dirtyPaths].filter(path=>targets.has(path)).sort();
  for (const path of dirtyTargets) issue("warning",path,"Potential migration target has existing edits; review exact overlapping changes and snapshot worktree/index before approval.");
  for (const path of targets) if (!safe(path)) issue("blocker",path,"Potential migration target is unsafe or linked.");
  return {mode:"assess",root:".",branch,head,dirty,dirtyPaths:[...dirtyPaths].sort(),dirtyTargets,activeSession,pmRoot,installedRules:rulesVersion,availableRules:shipped,schemaVersion,targetSchema:TARGET_SCHEMA,agents,managedSections:markers,section,skillInventory:{expected:expected.length,installed,missing:missingSkills,stale:installation.stale,ready:installation.ready,errors:installation.errors,locations:installation.locations??[],retired,scope:installation.scope,directory:installation.directory},legacyHandoffs:handoffs,customHandoffs,artifacts,sites,proposals,issues,canApply:!issues.some(i=>i.severity==="blocker"),note:"Read-only inventory. Review provenance, conflicts, approval and rollback before any writes."};
}

if (import.meta.main || process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2);
  let root=process.cwd(), pmRoot:string|undefined, location:string|undefined;
  const sources:string[]=[];
  for(let i=0;i<args.length;i++){
    const flag=args[i], value=args[++i];
    if(!value || value.startsWith("--") || !["--root","--pm-root","--source","--directory"].includes(flag)) {
      console.error("Usage: bun assess.ts [--root DIR] [--pm-root REPO_RELATIVE] [--source REPO_RELATIVE]... [--directory SKILL_DIR]"); process.exit(2);
    }
    if(flag==="--root")root=value; else if(flag==="--pm-root")pmRoot=value; else if(flag==="--directory")location=value; else sources.push(value);
  }
  try { const result=assess(root,{pmRoot,sources,location}); console.log(JSON.stringify(result,null,2)); process.exitCode=result.canApply?0:1; }
  catch(e){console.error(`Assessment failed: ${(e as Error).message}`);process.exitCode=2;}
}
