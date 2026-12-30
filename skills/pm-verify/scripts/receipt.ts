// A completion receipt binds observed checks to the committed source revision.
// The checkpoint may add PM-only files afterwards; source changes always stale
// the receipt. This is a consistency guard, not cryptographic proof of testing.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { gate, itemContext, parseProduct, prose, readProductFiles } from "../../pm-docs/references/pm-export/scripts/product.ts";

export type Receipt = {
  item: string; revision: string; profile: "standard"|"high";
  checks: {name:string; command:string; outcome:"passed"|"failed"|"not-run"; required:boolean; evidence:string}[];
  review: {mode:"independent"|"self"; findings:{severity:"blocker"|"major"|"minor"|"observation"; status:"resolved"|"deferred"|"open"; detail:string}[]};
  requirements: {id:string;fingerprint:string}[];
  acceptance: "accepted"|"not-required"|"pending"|"rejected";
};
const sha = /^[0-9a-f]{40}(?:[0-9a-f]{24})?$/;
const itemId = /^R-\d{3,}$/;
const nonempty=(x:unknown)=>typeof x==="string" && !!x.trim();
export const receiptPath=(pmRoot:string,item:string)=>join(pmRoot,"assurance",item+".md");
export function recordedRulesVersion(config:string):number|null {
  const fields=[...prose(config).matchAll(/^- Rules version:[^\n]*$/gm)];
  if(fields.length!==1)return null;
  const value=/^- Rules version:[ \t]*(\d+)[ \t]*$/.exec(fields[0]![0])?.[1];
  const version=Number(value);
  return value && Number.isSafeInteger(version) && version>0 ? version : null;
}
export function receiptRequired(config:string) {
  const version=recordedRulesVersion(config);
  return version===null || version>=26;
}
const rulesVersion=(config:string)=>recordedRulesVersion(config)??0;
const normalise=(s:string)=>s.trim().replace(/\s+/g," ");
// These criteria come from the verified revision, not a self-selected list.
// Reuse check.name as the crosswalk, so the receipt needs no duplicated fields.
function checkpointItem(text:string): string|undefined {
  const clean=prose(text);
  return /^- Status: active\s*$/m.test(clean)?/^- Item: (R-\d{3,})(?:\s|$)/m.exec(clean)?.[1]:undefined;
}
export function checkpointCriteria(text:string,item:string): string[] {
  if(checkpointItem(text)!==item) return [];
  const clean=prose(text);
  const section=clean.split(/^## Done when\s*$/mi)[1]?.split(/^## /m)[0]??"";
  const criteria:string[]=[];
  for(const line of section.split(/\r?\n/)) {
    const m=/^- (\S.*)$/.exec(line);
    if(m) criteria.push(normalise(m[1]!));
    else if(/^ {2,}\S/.test(line) && criteria.length) criteria[criteria.length-1]+=" "+normalise(line);
  }
  return criteria;
}
const git=(root:string,...args:string[])=>spawnSync("git",["--no-optional-locks","-C",root,...args],{encoding:"utf8",timeout:10000,maxBuffer:2*1024*1024});
export function checkReceipt(root:string,pmRoot:string,item:string,text?:string): string[] {
  const errors:string[]=[];
  const pm=pmRoot.replace(/\\/g,"/").replace(/\/$/,"");
  if(!itemId.test(item) || !pm || pm.startsWith("/") || /^[a-z]:/i.test(pm) || pm.split("/").some(p=>!p||p===".."||p==="."||p===".git") || /[:*?\[\]]/.test(pm)) return ["Invalid item or PM root."];
  try {
    const file=join(root,receiptPath(pm,item));
    const content=text??(existsSync(file)?readFileSync(file,"utf8"):"");
    const block=/^# Verification receipt\r?\n\s*```json\r?\n([\s\S]*?)^```\s*$/m.exec(content);
    if(!block) return ["Missing or malformed verification receipt for "+item+"."];
    const r=JSON.parse(block[1]) as Receipt;
    if(r.item!==item || !sha.test(r.revision) || !["standard","high"].includes(r.profile)) return ["Invalid receipt identity, revision or profile."];
    if(!Array.isArray(r.checks) || !r.checks.length || !r.checks.some(c=>c.required && c.outcome==="passed")) errors.push("No required passing checks.");
    else for(const c of r.checks) {
      if(!c || !nonempty(c.name) || !nonempty(c.command) || !nonempty(c.evidence) || typeof c.required!=="boolean" || !["passed","failed","not-run"].includes(c.outcome)) errors.push("Malformed check.");
      else if(c.required && c.outcome!=="passed") errors.push("Required check did not pass: "+c.name);
      else if(c.outcome==="failed") errors.push("Unresolved failed check: "+c.name);
    }
    const configPath=join(root,pm,"config.md");
    const config=existsSync(configPath)?readFileSync(configPath,"utf8"):"";
    if(recordedRulesVersion(config)===null) errors.push("Rules version is missing, invalid or duplicated; assess setup before verification.");
    const revisionConfig=git(root,"show",r.revision+":"+pm+"/config.md");
    const headConfig=git(root,"show","HEAD:"+pm+"/config.md");
    if(Math.max(rulesVersion(config),rulesVersion(revisionConfig.stdout??""),rulesVersion(headConfig.stdout??""))>=30) {
      const revisionNow=git(root,"show",r.revision+":"+pm+"/NOW.md");
      const criteria=revisionNow.status===0?checkpointCriteria(revisionNow.stdout,item):[];
      if(!criteria.length) errors.push("Verified revision lacks the item's committed Done when checkpoint.");
      else {
        const currentPath=join(root,pm,"NOW.md");
        const currentText=existsSync(currentPath)?readFileSync(currentPath,"utf8"):"";
        const current=checkpointCriteria(currentText,item);
        if(checkpointItem(currentText)===item && JSON.stringify(current)!==JSON.stringify(criteria))
          errors.push("Current Done when differs from the verified checkpoint; re-verify.");
        for(const criterion of criteria) {
          if(!Array.isArray(r.checks) || !r.checks.some(c=>c && nonempty(c.name) &&
            normalise(c.name)===criterion && c.required===true && c.outcome==="passed" && nonempty(c.evidence) && nonempty(c.command)))
            errors.push("No passing required receipt check for Done when: "+criterion);
        }
      }
    }
    if(!r.review || !["independent","self"].includes(r.review.mode) || !Array.isArray(r.review.findings)) errors.push("Missing review.");
    else for(const f of r.review.findings) {
      if(!f || !nonempty(f.detail) || !["blocker","major","minor","observation"].includes(f.severity) || !["resolved","deferred","open"].includes(f.status)) errors.push("Malformed review finding.");
      else if(f.status!=="resolved" && (["blocker","major"].includes(f.severity)||f.status==="open")) errors.push("Unresolved review finding: "+f.detail);
    }
    if(!["accepted","not-required"].includes(r.acceptance)) errors.push("Manual acceptance unresolved.");
    if(git(root,"merge-base","--is-ancestor",r.revision,"HEAD").status!==0) errors.push("Verification revision is not an ancestor of current HEAD.");
    // The completion record, ledger and exported planning state may change.
    // All source paths, including docs/specs and docs/plans, must be identical.
    const diff=git(root,"diff","--quiet",r.revision,"HEAD","--",".",`:(exclude)${pm}`);
    if(diff.status!==0) errors.push("Verified implementation changed; re-run verification.");
    const dirty=git(root,"status","--porcelain=v1","--untracked-files=normal","--",".",`:(exclude)${pm}`);
    if(dirty.status!==0 || dirty.stdout.trim()) errors.push("Uncommitted source changes; verify a committed revision.");
    const product=parseProduct(readProductFiles(join(root,pm)));
    // An item's own fingerprint is insufficient if a transitive prerequisite
    // changes or the delivery link is removed after verification.
    const expected=itemContext(product.requirements,item).map(x=>({id:x.id,fingerprint:x.fingerprint})).sort((a,b)=>a.id.localeCompare(b.id));
    if(!Array.isArray(r.requirements) || JSON.stringify(r.requirements.map(x=>({id:x.id,fingerprint:x.fingerprint})).sort((a,b)=>a.id.localeCompare(b.id)))!==JSON.stringify(expected)) errors.push("Linked requirement context changed or was not recorded; re-verify.");
    errors.push(...gate(product,item,r.revision));
  } catch(e) { errors.push("Cannot validate receipt: "+(e as Error).message); }
  return errors;
}
if (import.meta.main || process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [item,...args]=process.argv.slice(2);
  const get=(f:string,d:string)=>args.includes(f)?args[args.indexOf(f)+1]:d;
  if(!itemId.test(item??"")) { console.error("Usage: receipt.ts R-NNN [--root DIR] [--pm-root DIR]"); process.exit(2); }
  const errors=checkReceipt(resolve(get("--root",".")),get("--pm-root","planning"),item);
  console.log(JSON.stringify({item,errors},null,2)); process.exitCode=errors.length?1:0;
}
