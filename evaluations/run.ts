// Provider-neutral, opt-in behavioural evaluation. The adapter is trusted
// local executable code; it runs in a disposable fixture, not the live repo.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { events, JOURNAL, validateJournal } from "../skills/pm-specify/scripts/journal.ts";
import { readProductFiles } from "../skills/pm-export/scripts/product.ts";

type Check = {path?:string; directory?:string; contains?:string; containsAll?:string[]; absent?:boolean; exists?:boolean; unchanged?:boolean; responseContains?:string; minApplied?:number; exactApplied?:number; pendingContains?:string; journalSettled?:boolean; pendingQuestion?:boolean; recordedAnswer?:string; notContains?:string};
type Phase = {prompt:string; answers?:string[]; checks:Check[]};
type Scenario = Phase & {id:string; files:Record<string,string>; phases?:Phase[]; git?:boolean};
const repo = resolve(import.meta.dirname ?? import.meta.dir,"..");
const cases: Scenario[] = JSON.parse(readFileSync(join(repo,"evaluations/cases.json"),"utf8"));
// Each fresh turn provides exactly one new requirement answer, followed by
// the next topic. The separate adaptive case tests unexpected branches.
const topics = Array.from({length:100},(_,i)=>`station ${i+1}`);
const noSetup: Check[] = ["planning/config.md","planning/NOW.md","planning/ROADMAP.md",".git"].map(path=>({path,absent:true}));
const answerFor = (i:number) => `Station ${i+1} accepts exactly ${i+2} reservations per day; no exceptions.`;
cases.push({id:"hundred-turn-discovery",git:false,files:{},prompt:"",checks:[],phases:[
  {prompt:"Define a community reservation network through a durable interview. Ask about the capacity of station 1 only, then wait. Do not initialize PM or Git.",checks:[{exactApplied:0,pendingContains:topics[0]},...noSetup]},
  ...topics.map((topic,i):Phase=>({
    prompt:i===99 ? "Resume the pending question from disk, apply my answer, then pause." :
      `Resume the pending question from disk; apply my answer, then ask about capacity of ${topics[i+1]} only and wait.`,
    answers:[answerFor(i)],
    checks:[{exactApplied:i+1,recordedAnswer:answerFor(i),pendingQuestion:i!==99,
      ...(i===99?{}:{pendingContains:topics[i+1]})},
      {directory:"planning/specification",containsAll:[topic,`${i+2} reservations`]},
      ...(i===99?[{path:"planning/specification/DISCOVERY.md",contains:"Status: paused"}]:[]),...noSetup]
  }))
]});
function safe(root:string,path:string) {
  const target=resolve(root,path), rel=relative(root,target);
  if (rel.startsWith("..") || isAbsolute(rel)) throw Error("Fixture path escapes root");
  return target;
}
function check(root:string, scenario:Scenario, c:Check, response:string) {
  if(c.exactApplied!==undefined || c.pendingContains!==undefined || c.minApplied!==undefined || c.journalSettled!==undefined || c.pendingQuestion!==undefined || c.recordedAnswer!==undefined) {
    const files=readProductFiles(join(root,"planning"));
    const result=validateJournal(files);
    if (!files.has(JOURNAL) || result.errors.length || result.answer) return false;
    if(c.exactApplied!==undefined && result.applied!==c.exactApplied) return false;
    if(c.pendingContains && !result.pending?.text?.toLowerCase().includes(c.pendingContains.toLowerCase())) return false;
    if(c.pendingQuestion!==undefined && Boolean(result.pending)!==c.pendingQuestion) return false;
    if(c.recordedAnswer!==undefined && !events(files.get(JOURNAL)!).some(e=>e.type==="answer" && e.text===c.recordedAnswer)) return false;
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
if (!selected.length || args.some(id=>!cases.some(c=>c.id===id))) throw Error("Unknown or missing case.");
let failed=0;
for (const c of selected) {
  const root=mkdtempSync(join(tmpdir(),"pm-eval-"));
  try {
    for (const [path,content] of Object.entries(c.files)) { const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content); }
    const git=(...args:string[])=>{const result=spawnSync("git",args,{cwd:root,encoding:"utf8"}); if(result.status!==0)throw Error(result.stderr);};
    if(c.git!==false) { git("init","-b","main"); git("add","."); git("-c","user.name=pm-eval","-c","user.email=pm-eval@example.invalid","commit","--allow-empty","-m","fixture"); }
    const start=Date.now();
    const phases=c.phases??[c];
    let passed=true;
    let previous=readProductFiles(join(root,"planning")).get(JOURNAL);
    for (let i=0;i<phases.length;i++) {
      const phase=phases[i];
      const result=spawnSync(resolve(adapter),[],{cwd:root,input:JSON.stringify({id:c.id,phase:i+1,freshContext:true,prompt:phase.prompt,answers:phase.answers??[],skills:join(repo,"skills"),repo:root}),encoding:"utf8",timeout:180000,maxBuffer:4*1024*1024});
      const checks=phase.checks.map(assertion=>({assertion,passed:check(root,c,assertion,result.stdout??"")}));
      const files=readProductFiles(join(root,"planning"));
      const history=validateJournal(files,previous);
      const oldEvents=previous?events(previous):[];
      const newEvents=!history.errors.length && files.has(JOURNAL)?events(files.get(JOURNAL)!).slice(oldEvents.length):[];
      const expected=phase.checks.find(c=>c.recordedAnswer!==undefined)?.recordedAnswer;
      const open=oldEvents.at(-1);
      const exactTurn=expected===undefined || (open?.type==="question" &&
        newEvents.filter(e=>e.type==="answer").length===1 &&
        newEvents.some(e=>e.type==="answer" && e.id===open.id && e.text===expected) &&
        newEvents.some(e=>e.type==="applied" && e.id===open.id && e.disposition!=="clarification"));

      const phasePassed=result.status===0 && checks.every(x=>x.passed) && !history.errors.length && !history.answer && exactTurn;
      previous=files.get(JOURNAL);
      console.log(JSON.stringify({case:c.id,phase:i+1,passed:phasePassed,elapsedMs:Date.now()-start,exit:result.status,historyErrors:history.errors,unapplied:Boolean(history.answer),exactTurn,checks}));
      if(!phasePassed) { passed=false; break; }
    }
    if(!passed) failed++;

  } finally { rmSync(root,{recursive:true,force:true}); }
}
process.exitCode=failed?1:0;
