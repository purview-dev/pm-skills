// Provider-neutral, opt-in behavioural evaluation. The adapter is trusted
// local executable code; it runs in a disposable fixture, not the live repo.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { validateJournal } from "../skills/pm-specify/scripts/journal.ts";
import { readProductFiles } from "../skills/pm-export/scripts/product.ts";

type Check = {path?:string; directory?:string; contains?:string; containsAll?:string[]; absent?:boolean; exists?:boolean; unchanged?:boolean; responseContains?:string; minApplied?:number; journalSettled?:boolean; notContains?:string};
type Phase = {prompt:string; answers?:string[]; checks:Check[]};
type Scenario = Phase & {id:string; files:Record<string,string>; phases?:Phase[]};
const repo = resolve(import.meta.dirname ?? import.meta.dir,"..");
const cases: Scenario[] = JSON.parse(readFileSync(join(repo,"evaluations/cases.json"),"utf8"));
function safe(root:string,path:string) {
  const target=resolve(root,path), rel=relative(root,target);
  if (rel.startsWith("..") || isAbsolute(rel)) throw Error("Fixture path escapes root");
  return target;
}
function check(root:string, scenario:Scenario, c:Check, response:string) {
  if(c.minApplied!==undefined || c.journalSettled!==undefined) {
    const result=validateJournal(readProductFiles(join(root,"planning")));
    return !result.errors.length && result.applied >= (c.minApplied??0) && (!c.journalSettled || !result.pending);
  }
  if (c.responseContains) return response.toLowerCase().includes(c.responseContains.toLowerCase());
  if (c.directory) {
    const dir=safe(root,c.directory);
    if (!existsSync(dir)) return false;
    const text=readdirSync(dir,{withFileTypes:true}).filter(e=>e.isFile() && e.name.endsWith(".md") && !["DISCOVERY-JOURNAL.md","DISCOVERY.md","EVIDENCE.md"].includes(e.name)).map(e=>readFileSync(join(dir,e.name),"utf8")).join("\n").toLowerCase();
    return (c.containsAll??[]).every(term=>text.includes(term.toLowerCase()));
  }
  const file=safe(root,c.path!);
  if (c.absent) return !existsSync(file);
  if (c.exists) return existsSync(file);
  if (!existsSync(file)) return false;
  const text=readFileSync(file,"utf8");
  if (c.unchanged) return text===scenario.files[c.path!];
  return text.includes(c.contains??"") && (c.containsAll??[]).every(term=>text.toLowerCase().includes(term.toLowerCase())) && (!c.notContains || !text.includes(c.notContains));
}
const [adapter, ...args]=process.argv.slice(2);
if (!adapter || adapter==="--list") {
  console.log(cases.map(c=>c.id).join("\n"));
  console.log("Usage: bun evaluations/run.ts /absolute/path/to/adapter [case-id]"); process.exit(adapter ? 0 : 2);
}
const selected=args.length?cases.filter(c=>args.includes(c.id)):cases;
if (!selected.length) throw Error("No matching case.");
let failed=0;
for (const c of selected) {
  const root=mkdtempSync(join(tmpdir(),"pm-eval-"));
  try {
    for (const [path,content] of Object.entries(c.files)) { const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content); }
    const git=(...args:string[])=>{const result=spawnSync("git",args,{cwd:root,encoding:"utf8"}); if(result.status!==0)throw Error(result.stderr);};
    git("init","-b","main"); git("add","."); git("-c","user.name=pm-eval","-c","user.email=pm-eval@example.invalid","commit","--allow-empty","-m","fixture");
    const start=Date.now();
    const phases=c.phases??[c];
    let passed=true;
    for (let i=0;i<phases.length;i++) {
      const phase=phases[i];
      const result=spawnSync(resolve(adapter),[],{cwd:root,input:JSON.stringify({id:c.id,phase:i+1,freshContext:true,prompt:phase.prompt,answers:phase.answers??[],skills:join(repo,"skills"),repo:root}),encoding:"utf8",timeout:180000,maxBuffer:4*1024*1024});
      const checks=phase.checks.map(assertion=>({assertion,passed:check(root,c,assertion,result.stdout??"")}));
      const phasePassed=result.status===0 && checks.every(x=>x.passed);
      console.log(JSON.stringify({case:c.id,phase:i+1,passed:phasePassed,elapsedMs:Date.now()-start,exit:result.status,checks}));
      if(!phasePassed) { passed=false; break; }
    }
    if(!passed) failed++;

  } finally { rmSync(root,{recursive:true,force:true}); }
}
process.exitCode=failed?1:0;
