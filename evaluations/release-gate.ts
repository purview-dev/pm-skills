// Stable release evidence is tied to shipped skills and evaluation inputs.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const root = resolve(import.meta.dir, "..");
export const required = {
  "greenfield-no-git": 2, "unmanaged-git-discovery": 2,
  "legacy-import-discovery": 2, "managed-evolution": 2,
  "large-product-discovery": 3, "hundred-turn-discovery": 101,
  "explicit-setup-refresh": 1, "explicit-setup-current": 1, "explicit-strategy-during-execute": 1,
  "galley-handoff-regression": 4, "natural-autonomous-fix": 1,
  "manual-stage-stop": 1, "autonomous-safety-stop": 1,
  "intent-status-no-claim": 1, "recover-direct-fix": 1, "failed-verification": 1
};
export function inputDigest(at = root) {
  const hash = createHash("sha256");
  const files = readdirSync(join(at, "skills"), { recursive: true, withFileTypes: true })
    .filter(e=>e.isFile()).map(e=>join(e.parentPath, e.name))
    .concat(["run.ts","cases.json","release-gate.ts"].map(p=>join(at,"evaluations",p)))
    .concat(join(at,"scripts/handoff-contract.ts"));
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
  if (evidence.digest!==digest || !Array.isArray(evidence.hosts) ||
      evidence.hosts.length<2 || new Set(evidence.hosts.map(h=>h.host)).size!==evidence.hosts.length) return false;
  return evidence.hosts.every(h=>typeof h.host==="string" && h.host.trim() &&
    Array.isArray(h.results) &&
    h.results.length===Object.values(required).reduce((a,b)=>a+b,0) &&
    Object.entries(required).every(([id,count])=>
      Array.from({length:count},(_,i)=>i+1).every(phase=>
        h.results.filter(r=>r.case===id && r.phase===phase && r.passed===true).length===1)));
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
    if (!hostA.trim() || !hostB.trim() || hostA===hostB || realpathSync(adapterA)===realpathSync(adapterB)) throw Error("Supply two distinct trusted host adapters.");
    const hosts:Host[]=[];
    for (const [host,adapter] of [[hostA,adapterA],[hostB,adapterB]]) {
      // Transcripts of both hosts are kept beside the evidence for review; they
      // are gitignored, and the digest above ties the run to the exact inputs.
      const transcripts=process.env.PM_EVAL_TRANSCRIPT_DIR??join(root,"evaluations/transcripts",host);
      const run=spawnSync(process.execPath,[join(root,"evaluations/run.ts"),resolve(adapter),...Object.keys(required)],{cwd:root,encoding:"utf8",maxBuffer:32*1024*1024,env:{...process.env,PM_EVAL_TRANSCRIPT_DIR:transcripts}});
      if(run.status!==0) { console.error(run.stdout,run.stderr); process.exit(1); }
      const results=run.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line));
      hosts.push({host,results});
    }
    const evidence={digest,hosts};
    if (!verifyEvidence(evidence,inputDigest())) throw Error("Missing results or evaluation inputs changed.");
    writeFileSync(file,JSON.stringify(evidence,null,2)+"\n");
    console.log("Evidence saved. Review actual transcripts, then commit the evidence with the stable release PR.");
  } else {
    console.error("Usage: release-gate.ts check | run <host A> <adapter A> <host B> <adapter B>");
    process.exitCode=2;
  }
}
