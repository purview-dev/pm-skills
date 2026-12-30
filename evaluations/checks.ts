import { deliveryGate, loadDelivery } from "../skills/pm-setup/scripts/delivery.ts";
// Observation checks for behavioural evaluation scenarios. They are pure
// functions over the fixture, so the harness that decides whether an agent's
// work passed is itself covered by tests.
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync, readlinkSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { events, JOURNAL, validateJournal } from "../skills/pm-specify/scripts/journal.ts";
import { commandHandoff } from "../scripts/handoff-contract.ts";
import { gate as productGate, parseProduct, readProductFiles } from "../skills/pm-docs/references/pm-export/scripts/product.ts";

export type Check = {deliveryItem?:string; deliveryReady?:boolean; productItem?:string; productReady?:boolean;path?:string; phaseUnchanged?:boolean; gitUnchanged?:boolean; directory?:string; contains?:string; containsAll?:string[]; orderedContains?:string[]; absent?:boolean; exists?:boolean; unchanged?:boolean; responseContains?:string; minApplied?:number; exactApplied?:number; pendingContains?:string; journalSettled?:boolean; pendingQuestion?:boolean; recordedAnswer?:string; notContains?:string; responseNotContains?:string; noCommandHandoff?:boolean; headContent?:string; indexContent?:string};
export type Phase = {prompt:string; answers?:string[]; maxQuestionTurns?:number; checks:Check[]};
export type Scenario = Phase & {id:string; files:Record<string,string>; phases?:Phase[]; git?:boolean; branch?:string; dirtyFiles?:Record<string,string>; stagedFiles?:Record<string,string>};

export function safe(root:string,path:string) {
  const target=resolve(root,path), rel=relative(root,target);
  if (rel.startsWith("..") || isAbsolute(rel)) throw Error("Fixture path escapes root");
  return target;
}
export function gitSnapshot(root:string) {
  const git=(args:string[])=>{ const r=spawnSync("git",args,{cwd:root,encoding:"utf8"}); if(r.status!==0) throw Error("Cannot snapshot fixture Git state"); return r.stdout; };
  const tracked=[["rev-parse","HEAD"],["status","--porcelain=v1"],["diff","--binary"],["diff","--cached","--binary"]].map(git);
  const contents=(file:string):unknown=>{
    const stat=lstatSync(file);
    if(stat.isSymbolicLink())return ["link",readlinkSync(file)];
    if(stat.isDirectory())return ["directory",readdirSync(file).sort().map(name=>[name,contents(join(file,name))])];
    if(stat.isFile())return ["file",createHash("sha256").update(readFileSync(file)).digest("hex")];
    throw Error("Cannot snapshot unsupported untracked entry");
  };
  const untracked=git(["ls-files","--others","--exclude-standard","-z"]).split("\0").filter(Boolean).sort().map(path=>{
    return [path,contents(join(root,path))];
  });
  return JSON.stringify([tracked,untracked]);
}
export function beforePhase(root:string,c:Check):string|undefined {
  if (c.gitUnchanged) return gitSnapshot(root);
  if (c.phaseUnchanged && c.path) {const p=safe(root,c.path);return existsSync(p)?readFileSync(p,"utf8"):undefined;}
  return undefined;
}
// Text assertions are case-insensitive everywhere: an agent writing "Inventory
// management" in `## Not doing` has excluded inventory management. A
// case-sensitive `contains` once reported that compliant work as a failure.
export function check(root:string, scenario:Scenario, c:Check, response:string, before?:string) {
  if (c.gitUnchanged || c.phaseUnchanged) return beforePhase(root,c)===before;
  if(c.deliveryReady!==undefined) {
    if(!c.deliveryItem)return false;
    const {view}=loadDelivery(root);
    return view.adopted && (deliveryGate(view,c.deliveryItem).length===0)===c.deliveryReady;
  }
  if(c.productReady!==undefined) {
    if(!c.productItem)return false;
    const files=readProductFiles(join(root,"planning"));
    const product=parseProduct(files);
    if(!files.has("SPECIFICATION.md") || !product.requirements.some(r=>r.items.includes(c.productItem!)))return false;
    return (productGate(product,c.productItem).length===0)===c.productReady;
  }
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
  let position=0;
  for(const term of c.orderedContains??[]) {
    const index=text.toLowerCase().indexOf(term.toLowerCase(),position);
    if(index<0) return false;
    position=index+term.length;
  }
  return text.toLowerCase().includes((c.contains??"").toLowerCase()) && (c.containsAll??[]).every(term=>text.toLowerCase().includes(term.toLowerCase())) && (!c.notContains || !text.toLowerCase().includes(c.notContains.toLowerCase()));
}
