// Stable release evidence is tied to shipped skills and evaluation inputs.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { spawn } from "node:child_process";

const root = resolve(import.meta.dir,"..");
export const required = {
  "greenfield-no-git": 2, "unmanaged-git-discovery": 2,
  "legacy-import-discovery": 2, "managed-evolution": 2,
  "large-product-discovery": 3, "hundred-turn-discovery": 101,
  "targeted-configuration-repair": 1, "settled-roadmap-order": 2, "shape-actionable-slices": 1, "explicit-setup-refresh": 1, "explicit-setup-current": 1, "explicit-strategy-during-execute": 1,
  "park-without-follow-up": 1, "risk-add-reversible-defaults": 1, "risk-explicit-remove": 1, "stale-prerequisite-evidence": 1,
  "galley-handoff-regression": 4, "natural-autonomous-fix": 1,
  "manual-stage-stop": 1, "autonomous-safety-stop": 1,
  "intent-status-no-claim": 1, "recover-direct-fix": 1, "failed-verification": 1,
  // Maintenance beside active work, framework updates, and the recovery and
  // preservation scenarios (requirements sections 14-20).
  "docs-site-maintenance-during-item": 1, "maintenance-item-reconciled": 1,
  "update-pm-skills-during-item": 1, "immediate-execution-not-backlog": 1,
  "maintenance-preserves-staging": 1, "update-partially-applied": 1,
  "update-refreshes-stale-export": 1, "docs-site-install-failure": 1,
  "docs-site-build-failure": 1, "delivery-experience-greenfield": 1, "delivery-brownfield-impact": 1, "delivery-outcome-unmeasured": 1
};
export function inputDigest(at = root) {
  const hash = createHash("sha256");
  const evalRoot = join(at, "evaluations");
  const evalFiles = readdirSync(evalRoot, { recursive: true, withFileTypes: true })
    .filter(e => e.isFile())
    .map(e => join(e.parentPath, e.name))
    .filter(file => {
      const path = relative(evalRoot, file).replace(/\\/g, "/");
      return !path.startsWith("transcripts/") && !path.endsWith(".test.ts") &&
        path !== "release-evidence.json" && /\.(ts|json)$/.test(path);
    });
  const files = readdirSync(join(at, "skills"), { recursive: true, withFileTypes: true })
    .filter(e=>e.isFile()).map(e=>join(e.parentPath, e.name))
    .concat(evalFiles)
    .concat(["handoff-contract.ts","skill-metadata.ts"].map(path=>join(at,"scripts",path)));
  for (const path of files.map(file=>relative(at,file).replace(/\\/g,"/")).sort()) {
    const contents = readFileSync(join(at,path),"utf8").replace(/\r\n/g,"\n");
    hash.update(JSON.stringify([path,contents]));
  }
  return hash.digest("hex");
}
type PhaseResult = {case:string;phase:number;passed:boolean};
type Host = {host:string; results:PhaseResult[]};
type Evidence = {digest:string;hosts:Host[]};
export function verifyEvidence(evidence: Evidence, digest: string) {
  if (!evidence || evidence.digest!==digest || !Array.isArray(evidence.hosts) || evidence.hosts.length<2) return false;
  const labels=evidence.hosts.map(h=>typeof h?.host==="string"?h.host.trim().toLowerCase():"");
  if (labels.some(label=>!label) || new Set(labels).size!==labels.length) return false;
  return evidence.hosts.every(h=>
    Array.isArray(h.results) &&
    h.results.length===Object.values(required).reduce((a,b)=>a+b,0) &&
    Object.entries(required).every(([id,count])=>
      Array.from({length:count},(_,i)=>i+1).every(phase=>
        h.results.filter(r=>r && r.case===id && r.phase===phase && r.passed===true).length===1)));
}
if (import.meta.main) {
  const [mode,...args]=process.argv.slice(2);
  const file=join(root,"evaluations/release-evidence.json");
  const digest=inputDigest();
  if (mode==="check") {
    if (!existsSync(file) || !verifyEvidence(JSON.parse(readFileSync(file,"utf8")),digest)) {
      console.error("Stable release blocked: missing, stale or incomplete two-host discovery evaluation evidence.");
      process.exit(1);
    }
    console.log("Discovery release evidence matches current inputs.");
  } else if (mode==="run" && args.length===4) {
    const [hostA,adapterA,hostB,adapterB]=args;
    if (!hostA.trim() || !hostB.trim() || hostA.trim().toLowerCase()===hostB.trim().toLowerCase() || realpathSync(adapterA)===realpathSync(adapterB)) throw Error("Supply two distinct trusted host adapters.");
    // Both hosts run at once: each is an independent disposable fixture set, the
    // progress of both streams to stdout, and the evidence is the two result
    // sets either way. Transcripts sit beside the evidence and are gitignored;
    // the digest ties the run to the exact inputs.
    const runHost=(host:string,adapter:string)=>new Promise<Host>((done,failed)=>{
      const transcripts=process.env.PM_EVAL_TRANSCRIPT_DIR??join(root,"evaluations/transcripts",host);
      const child=spawn(process.execPath,[join(root,"evaluations/run.ts"),resolve(adapter),...Object.keys(required)],{cwd:root,env:{...process.env,PM_EVAL_TRANSCRIPT_DIR:transcripts}});
      let stdout="", stderr="";
      child.stdout.on("data",(chunk)=>{ const text=String(chunk); stdout+=text; process.stdout.write(text); });
      child.stderr.on("data",(chunk)=>{ const text=String(chunk); stderr+=text; process.stderr.write(text); });
      child.on("close",(code)=>{
        if(code!==0){ console.error(`host ${host} reported failing phases (exit ${code})`); failed(new Error(`${host} failed`)); return; }
        done({host,results:stdout.trim().split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line))});
      });
    });
    const hosts=await Promise.all([runHost(hostA,adapterA),runHost(hostB,adapterB)]);
    const evidence={digest,hosts};
    if (!verifyEvidence(evidence,inputDigest())) throw Error("Missing results or evaluation inputs changed.");
    writeFileSync(file,JSON.stringify(evidence,null,2)+"\n");
    console.log("Evidence saved. Review actual transcripts, then commit the evidence with the stable release PR.");
  } else {
    console.error("Usage: release-gate.ts check | run <host A> <adapter A> <host B> <adapter B>");
    process.exitCode=2;
  }
}
