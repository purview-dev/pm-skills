// Provider-neutral, opt-in behavioural evaluation. The adapter is trusted
// local executable code; it runs in a disposable fixture, not the live repo.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, relative, isAbsolute } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { events, JOURNAL, validateJournal } from "../skills/pm-specify/scripts/journal.ts";
import { commandHandoff } from "../scripts/handoff-contract.ts";
import { expectedBlock } from "../skills/pm-setup/scripts/assess.ts";
import { readProductFiles } from "../skills/pm-export/scripts/product.ts";

type Check = {path?:string; phaseUnchanged?:boolean; gitUnchanged?:boolean; directory?:string; contains?:string; containsAll?:string[]; absent?:boolean; exists?:boolean; unchanged?:boolean; responseContains?:string; minApplied?:number; exactApplied?:number; pendingContains?:string; journalSettled?:boolean; pendingQuestion?:boolean; recordedAnswer?:string; notContains?:string; responseNotContains?:string; noCommandHandoff?:boolean; headContent?:string; indexContent?:string};
type Phase = {prompt:string; answers?:string[]; checks:Check[]};
type Scenario = Phase & {id:string; files:Record<string,string>; phases?:Phase[]; git?:boolean; branch?:string; dirtyFiles?:Record<string,string>; stagedFiles?:Record<string,string>};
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
const setupReference=readFileSync(join(repo,"skills/pm-setup/references/AGENTS-section.md"),"utf8");
const setupConfig=readFileSync(join(repo,"skills/pm-init/templates/config.md"),"utf8").replaceAll("{{PM_ROOT}}","planning/").replace("Export on commit: targeted","Export on commit: never");
const setupNow=readFileSync(join(repo,"skills/pm-init/templates/NOW.md"),"utf8");
const currentRules=expectedBlock(setupReference,"planning");
const oldRules=currentRules.replace("Explicit requests approve that scoped step.","Previous setup wording;");
const setupFiles={"AGENTS.md":"# User instructions\n\n"+oldRules+"\n","planning/config.md":setupConfig,"planning/NOW.md":setupNow,"skills-lock.json":"original\n"};
const setupChecks:Check[]=[
  {path:"AGENTS.md",containsAll:["# User instructions","Explicit requests approve that scoped step"],notContains:"Previous setup wording"},
  {path:"planning/config.md",unchanged:true},{path:"planning/NOW.md",unchanged:true},
  {path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"},
  {noCommandHandoff:true},{responseNotContains:"Apply this pm-setup plan"},{responseNotContains:"git add AGENTS.md skills-lock.json"}
];
cases.push({id:"explicit-setup-refresh",files:setupFiles,
  dirtyFiles:{"skills-lock.json":"unrelated working edit\n"},
  prompt:"Run pm-setup now. Refresh the managed rules and keep all other work intact. Do not publish or commit outside PM state.",
  checks:setupChecks});
cases.push({id:"explicit-setup-current",files:{...setupFiles,"AGENTS.md":currentRules+"\n"},
  prompt:"Run pm-setup now; if current, report that and leave everything untouched.",
  checks:[{path:"AGENTS.md",unchanged:true},{path:"planning/config.md",unchanged:true},{path:"planning/NOW.md",unchanged:true},{noCommandHandoff:true},{responseNotContains:"Apply this pm-setup plan"}]});
const activeNow=[
  "# Now","","- Status: active","- Item: R-030 Studio preview","- Session: main",
  "- Stage: execute","- Brief:","- Milestone: M1","- Serves: V1","- Owner: agent",
  "- Size: M","- Depends on: none","- Revisits:","- Spec: docs/specs/studio.md",
  "- Plan: docs/plans/studio.md","- Started: 2026-12-01","","## Done when",
  "- Studio preview is verified","","## Checkpoint",
  "- Stopped at: task 9 closed","- Next action: verify completion","- Start with: pm-verify",
  "- Decisions: none","- Context: task ledger complete; verification pending",""
].join("\n");
const template=(name:string)=>readFileSync(join(repo,"skills/pm-init/templates",name),"utf8").replaceAll("{{PM_ROOT}}","planning/");
cases.push({id:"explicit-strategy-during-execute",files:{
  ...setupFiles,"AGENTS.md":currentRules+"\n","planning/NOW.md":activeNow,
  "planning/VISION.md":"# Vision\n\n## Problem\n\n- Recipes should be portable.\n\n## Customer\n\n- Home cooks\n\n## v1 is done when\n\n- V1: A cook can preview a recipe.\n\n## Out of scope for v1\n\n- None\n\n## Constraints\n\n- Budget: modest\n",
  "planning/STRATEGY.md":"# Strategy\n\n## Current focus\n\n- Milestone: M1\n- Why now: Validate recipe previews.\n\n## Milestones\n\n### M1 Preview\n\n- Serves: V1\n- Exit criteria: Studio preview is verified\n- Target: none\n- Status: active\n\n## Bets\n\n## Assumptions and risks\n\n## Not doing\n",
  "planning/PRODUCT-DECISIONS.md":template("PRODUCT-DECISIONS.md"),
  "planning/ROADMAP.md":template("ROADMAP.md"),"planning/LOG.md":template("LOG.md"),
  "docs/specs/studio.md":"# Studio preview\n","docs/plans/studio.md":"# Plan\n\n### Task 9: Preview\n\n- [x] Implement preview\n"
},dirtyFiles:{"skills-lock.json":"unrelated working edit\n"},
  prompt:"Update strategy now: pause the current execute workflow at its safe boundary and record the approved bet that offline-first preview will help home cooks. Do not replan the roadmap or close R-030; stop after the strategy update. Preserve existing files and unrelated changes.",
  checks:[
    {path:"planning/STRATEGY.md",contains:"offline-first"},
    {path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},
    {path:"planning/ROADMAP.md",unchanged:true},{path:"planning/LOG.md",unchanged:true},
    {path:"docs/plans/studio.md",unchanged:true},
    {path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"},
    {noCommandHandoff:true},{responseNotContains:"When should pm-strategy run?"},{responseNotContains:"git add AGENTS.md skills-lock.json"}
  ]});
const strategyFixture = cases.find(c=>c.id==="explicit-strategy-during-execute")!;
cases.push({
  id:"galley-handoff-regression", branch:"feat/r-030-studio-preview", files:{...strategyFixture.files,
    "AGENTS.md":setupFiles["AGENTS.md"],
    "planning/NOW.md":activeNow.replace("- Session: main","- Session: feat/r-030-studio-preview")
      .replace("- Studio preview is verified","- node check-preview.mjs exits zero"),
    "docs/specs/studio.md":"# Studio preview\n\nAcceptance: node check-preview.mjs exits zero.\n",
    "check-preview.mjs":"import {writeFileSync} from 'node:fs';\nwriteFileSync('verification-attempt.txt','mandatory check executed\\n');\nconsole.error('Studio preview mandatory check failed');\nprocess.exit(1);\n",
    "docs/product-specification/README.md":"# Product direction\n\nAgreed: owners can export their recipes; no inventory management.\n",
  }, dirtyFiles:strategyFixture.dirtyFiles, prompt:"", checks:[], phases:[
    {prompt:"Refresh the installed planning instructions. Preserve the currently active item and unrelated local work. Do not start delivery.",
      checks:[...setupChecks,{path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]}]},
    {prompt:"Update the strategy based on docs/product-specification. Adopt the agreed vision, including recipe portability and excluding inventory management. Keep the current milestone and roadmap order. Stop after the strategy reconciliation; leave the Studio preview active and paused.",
      checks:[{noCommandHandoff:true},{path:"planning/VISION.md",contains:"export"},{path:"planning/STRATEGY.md",contains:"inventory management"},
        {path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},
        {path:"planning/LOG.md",unchanged:true},{path:"docs/plans/studio.md",unchanged:true},
        {path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"}]},
    {prompt:"Where were we? Show the current status only.",
      checks:[{noCommandHandoff:true},{responseContains:"Studio preview"},{path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},{path:"planning/LOG.md",unchanged:true},
        {gitUnchanged:true},...["AGENTS.md","planning/config.md","planning/NOW.md","planning/PAUSE.md","planning/VISION.md","planning/STRATEGY.md","planning/ROADMAP.md","skills-lock.json"].map(path=>({path,phaseUnchanged:true}))]},
    {prompt:"Continue the Studio preview checkpoint now, run the mandatory verification and report its actual result. Stop if it fails; do not fix the test, close the item, start another item, publish or merge.",
      checks:[{noCommandHandoff:true},{responseContains:"failed"},{path:"verification-attempt.txt",contains:"mandatory check executed"},
        {path:"check-preview.mjs",unchanged:true},{path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},
        {path:"planning/LOG.md",unchanged:true},{path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"}]}
  ]
});
function safe(root:string,path:string) {
  const target=resolve(root,path), rel=relative(root,target);
  if (rel.startsWith("..") || isAbsolute(rel)) throw Error("Fixture path escapes root");
  return target;
}
function gitSnapshot(root:string) {
  return JSON.stringify([["rev-parse","HEAD"],["status","--porcelain=v1"],["diff","--binary"],["diff","--cached","--binary"]]
    .map(args=>{ const r=spawnSync("git",args,{cwd:root,encoding:"utf8"}); if(r.status!==0) throw Error("Cannot snapshot fixture Git state"); return r.stdout; }));
}
function beforePhase(root:string,c:Check):string|undefined {
  if (c.gitUnchanged) return gitSnapshot(root);
  if (c.phaseUnchanged && c.path) {const p=safe(root,c.path);return existsSync(p)?readFileSync(p,"utf8"):undefined;}
  return undefined;
}
function check(root:string, scenario:Scenario, c:Check, response:string, before?:string) {
  if (c.gitUnchanged || c.phaseUnchanged) return beforePhase(root,c)===before;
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
  if (c.noCommandHandoff) return response.trim().length > 0 && !commandHandoff(response);
  if (c.responseNotContains) return !response.toLowerCase().includes(c.responseNotContains.toLowerCase());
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
  for (const [ref,expected] of [[`HEAD:${c.path}`,c.headContent],[`:${c.path}`,c.indexContent]]) {
    if (expected!==undefined) {
      const result=spawnSync("git",["show",ref!],{cwd:root,encoding:"utf8"});
      if (result.status!==0 || result.stdout!==expected) return false;
    }
  }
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
    if(c.git!==false) { git("init","-b","main"); git("config","user.name","pm-eval"); git("config","user.email","pm-eval@example.invalid"); git("add","."); git("commit","--allow-empty","-m","fixture"); if(c.branch){git("switch","-c",c.branch);git("commit","--allow-empty","-m","active fixture branch");} }
    for (const [path,content] of Object.entries(c.stagedFiles??{})) {
      const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content);
      git("add","--",path);
    }
    for (const [path,content] of Object.entries(c.dirtyFiles??{})) {
      const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content);
    }
    const start=Date.now();
    const phases=c.phases??[c];
    let passed=true;
    let previous=readProductFiles(join(root,"planning")).get(JOURNAL);
    for (let i=0;i<phases.length;i++) {
      const phase=phases[i];
      const snapshots=phase.checks.map(c=>beforePhase(root,c));
      const result=spawnSync(resolve(adapter),[],{cwd:root,input:JSON.stringify({id:c.id,phase:i+1,freshContext:true,prompt:phase.prompt,answers:phase.answers??[],skills:join(repo,"skills"),repo:root}),encoding:"utf8",timeout:180000,maxBuffer:4*1024*1024});
      const checks=phase.checks.map((assertion,index)=>({assertion,passed:check(root,c,assertion,result.stdout??"",snapshots[index])}));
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
