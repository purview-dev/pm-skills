// Read-only validation of the append-only discovery journal.
import { readFileSync, existsSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { prose } from "../../pm-export/scripts/product.ts";

export const JOURNAL = "specification/DISCOVERY-JOURNAL.md";
type Event = { type: string; id: string; text?: string; area?: string; options?: Array<{key:string;label:string}>; recommended?: string|null; requirements?: string[]; disposition?: string; reason?: string };
export function events(text: string): Event[] {
  const block = /^# [^\n]+\r?\n\s*```jsonl\r?\n([\s\S]*?)^```\s*$/m.exec(text);
  if (!block || block.index!==0 || text.slice(block.index+block[0].length).trim()) throw Error("Expected H1 and one jsonl fenced block.");
  return block[1].split(/\r?\n/).filter(l=>l.trim()).map((line,i)=>{
    try { const e=JSON.parse(line); if (!e || typeof e!=="object" || Array.isArray(e)) throw Error(); return e; }
    catch { throw Error("Invalid event at row "+(i+1)); }
  });
}
const nonempty = (v:unknown): v is string => typeof v==="string" && v.trim().length>0;
export function validateJournal(files: Map<string,string>, previous?: string) {
  const errors:string[]=[];
  let pending:Event|null=null, answer:Event|null=null, applied=0, withdrawn=0;
  const ids=new Set<string>();
  const known=new Set([...files].filter(([p])=>p.startsWith("specification/") && p!==JOURNAL).flatMap(([,t])=>[...prose(t).matchAll(/^## (PS-\d{3,}) /gm)].map(m=>m[1])));
  const text=files.get(JOURNAL);
  if (text===undefined) return {errors:previous===undefined?[]:["Discovery journal removed."],pending,answer,applied,withdrawn,events:0};
  let rows:Event[]=[];
  try {
    rows=events(text);
    if (previous!==undefined) {
      const old=events(previous);
      if(old.length>rows.length || old.some((e,i)=>JSON.stringify(e)!==JSON.stringify(rows[i]))) errors.push("Historical discovery events changed or removed.");
    }
  } catch(e) { errors.push((e as Error).message); }
  for (const e of rows) {
    if (!/^Q-\d{3,}$/.test(e.id)) { errors.push("Invalid discovery question ID."); continue; }
    if (e.type==="question") {
      if(pending || ids.has(e.id) || !nonempty(e.area) || !nonempty(e.text) || !Array.isArray(e.options) ||
       e.options.some(o=>!o || !nonempty(o.key) || !nonempty(o.label)) ||
       new Set(e.options.map(o=>o.key)).size!==e.options.length ||
       !(e.recommended===null || e.options.some(o=>o.key===e.recommended))) { errors.push(e.id+": invalid, duplicate or overlapping question."); continue; }
      ids.add(e.id); pending=e; answer=null;
    } else if (!pending || pending.id!==e.id) errors.push(e.id+": event does not match open question.");
    else if (e.type==="answer") {
      if(answer || !nonempty(e.text)) errors.push(e.id+": duplicate or empty answer.");
      else answer=e;
    } else if(e.type==="applied") {
      if(!answer || !nonempty(e.reason) || !["agreed","proposed","deferred","excluded","clarification"].includes(e.disposition??"") ||
         !Array.isArray(e.requirements) || (e.disposition!=="clarification" && !e.requirements.length) ||
         e.requirements.some(id=>!known.has(id)) || new Set(e.requirements).size!==e.requirements.length) { errors.push(e.id+": unresolved answer or invalid requirement crosswalk."); continue; }
      pending=null; answer=null; applied++;
    } else if(e.type==="withdrawn" && !answer && nonempty(e.reason)) { pending=null; withdrawn++; }
    else errors.push(e.id+": invalid event order or type.");
  }
  const checkpoint=files.get("specification/DISCOVERY.md");
  const field=(name:string)=>checkpoint?.split(/\r?\n/).find(l=>l.startsWith("- "+name+": "))?.slice(name.length+4);
  if (!checkpoint || (field("Question ID")??"none")!==(pending?.id??"none") ||
      (field("Open question")??"none")!==(pending?.text??"none") ||
      (pending && field("Status")==="complete")) errors.push("Discovery checkpoint disagrees with journal.");
  return {errors,pending,answer,applied,withdrawn,events:rows.length};
}
// The journal is append-only, so the check compares against the committed file
// on its own: a rewrite of earlier events is refused here, not only by a caller
// that remembers to pass a previous snapshot. An untracked or uncommitted
// journal has no snapshot and validates as before (standalone books need no Git).
export function committedJournal(root: string, dir: string): string | undefined {
  const path = relative(root, join(dir, JOURNAL)).replace(/\\/g, "/");
  try {
    const shown = execFileSync("git", ["-C", root, "show", `HEAD:${path}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    return shown.trim() ? shown : undefined;
  } catch { return undefined; }
}
if (import.meta.main || process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const args=process.argv.slice(2), get=(flag:string)=>args[args.indexOf(flag)+1];
  const root=resolve(args.includes("--root")?get("--root"):".");
  // Follow the installed PM root unless explicitly supplied.
  const ruleFiles=["AGENTS.md","CLAUDE.md",".claude/CLAUDE.md"];
  const recorded=ruleFiles.flatMap(p=>existsSync(join(root,p))?[...readFileSync(join(root,p),"utf8").matchAll(/^- PM state directory: `([^`]+)`/gm)].map(m=>m[1]):[]);
  const dir=resolve(root,args.includes("--pm-root")?get("--pm-root"):recorded[0]??"planning");
  const {readProductFiles}=await import("../../pm-export/scripts/product.ts");
  const files=readProductFiles(dir);
  const result=validateJournal(files,committedJournal(root,dir));
  console.log(JSON.stringify(result,null,2)); process.exitCode=result.errors.length?1:result.answer?2:0;
}
