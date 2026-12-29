// Boundary policy is pure. Completion may read a bounded repository artefact;
// neither path executes commands, accesses the network, or grants permission.
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { recovery, type RecoveryFacts, type RecoveryResult } from "./recovery.ts";

export type Mode = "manual" | "hybrid" | "autonomous";
export type Boundary = "read" | "operation" | "switch" | "stage" | "task" | "decision" | "complete" | "publish" | "merge" | "next";
export type Facts = { mode: Mode; boundary: Boundary; authorised: boolean; userApproved?: boolean; explicit?: boolean; safeBoundary?: boolean; blocked?: boolean; foreign?: boolean; paused?: boolean; unresolved?: boolean; batch?: boolean; taskApproval?: boolean; recovery?: RecoveryFacts };
export type Result = { action: "continue" | "ask" | "stop" | "report"; reason: string } | RecoveryResult;
export function gate(f: Facts): Result {
  if (f.boundary === "complete") return {action:"stop",reason:"Completion requires handoff evidence."};
  return evaluateBoundary(f);
}
function evaluateBoundary(f: Facts): Result {
  if (!["manual","hybrid","autonomous"].includes(f.mode))
    throw new Error("Invalid mode: expected manual, hybrid or autonomous.");
  if (!["read","operation","switch","stage","task","decision","complete","publish","merge","next"].includes(f.boundary))
    throw new Error("Invalid boundary: expected read, operation, switch, stage, task, decision, complete, publish, merge or next.");
  if (typeof f.authorised!=="boolean") throw new Error("Invalid authorisation: authorised must be a boolean.");
  for (const key of ["userApproved","explicit","safeBoundary","blocked","foreign","paused","unresolved","batch","taskApproval"] as const)
    if (f[key] !== undefined && typeof f[key] !== "boolean") throw new Error("Invalid boundary fact: "+key);
  if (f.boundary==="read") return {action:"report",reason:"Read-only; no workflow writes."};
  if (f.paused) return {action:"stop",reason:"User paused or stopped."};
  if (f.foreign) return {action:"stop",reason:"Foreign ownership."};
  if (!f.authorised || f.unresolved) return {action:"ask",reason:"Missing scope, permission or material decision."};
  if (f.boundary==="decision" && !f.userApproved && !f.explicit) return {action:"ask",reason:"Decision not settled."};
  if (f.boundary==="next" && !f.batch && !f.explicit && !f.userApproved) return {action:"ask",reason:"No bounded multi-item continuation."};
  if (f.boundary==="switch" && !f.safeBoundary) return {action:"stop",reason:"Wait for the owning workflow's safe boundary."};
  if (f.blocked || f.recovery) {
    if (!f.recovery) return {action:"stop",reason:"Unclassified blocker; establish the cause before recovery."};
    return recovery(f.mode, f.recovery);
  }
  // Explicit means the user authorised this exact boundary, not the parent operation.
  if (f.explicit) return {action:"continue",reason:"Explicit scoped request; no repeat approval."};
  if (f.boundary==="switch" && !f.userApproved) return {action:"ask",reason:"Timing of the unrelated operation is unresolved."};
  if (f.boundary==="decision") return {action:"continue",reason:"Decision explicitly settled or delegated."};
  if (f.mode==="manual" && (f.boundary!=="task" || f.taskApproval) && !f.userApproved) return {action:"ask",reason:"Manual boundary confirmation."};
  return {action:"continue",reason:"Within approved scope and interaction policy."};
}
export type FileProof = { path: string; contains?: string; sha256?: string };
export type Evidence = { criterion: string; source: string; observed: string; passed: boolean; file?: FileProof };
export type HandoffFacts = Facts & {
  requestedContinuation: boolean;
  operationComplete: boolean;
  criteria?: string[];
  artifacts?: string[];
  evidence?: Evidence[];
};
const nonblank = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
// File claims are checked against current repository bytes. Commands and
// manual observations still require truthful tool/user evidence.
function fileEvidence(proof: unknown, root: string): boolean {
  if (!proof || typeof proof !== "object") return false;
  const p = proof as FileProof;
  if (!nonblank(p.path) || isAbsolute(p.path) || /^[a-z]:/i.test(p.path) ||
      p.path.split(/[\\/]/).some(part => part === ".." || part.toLowerCase() === ".git") ||
      (!nonblank(p.contains) && !nonblank(p.sha256)) ||
      (p.contains !== undefined && !nonblank(p.contains)) ||
      (p.sha256 !== undefined && !/^[a-f0-9]{64}$/i.test(p.sha256))) return false;
  try {
    const base = realpathSync(root), target = resolve(base,p.path);
    const rel = relative(base, realpathSync(target));
    if (!rel || rel === ".." || rel.startsWith("..\\") || rel.startsWith("../") || isAbsolute(rel) ||
        rel.split(/[\\/]/).some(part => part.toLowerCase() === ".git")) return false;
    const stat = lstatSync(target);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size > 16*1024*1024) return false;
    const bytes=readFileSync(target);
    return (p.contains === undefined || bytes.toString("utf8").includes(p.contains)) &&
      (p.sha256 === undefined || createHash("sha256").update(bytes).digest("hex")===p.sha256.toLowerCase());
  } catch { return false; }
}
export function evidenceComplete(value: unknown, root=process.cwd()): boolean {
  return Array.isArray(value) && value.length > 0 && value.every(e =>
    e && nonblank(e.criterion) && nonblank(e.source) && nonblank(e.observed) && e.passed === true &&
    (e.file === undefined || fileEvidence(e.file,root)))
    && new Set(value.map(e => e.criterion.trim().toLowerCase())).size === value.length;
}
const criterionKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
function completionEvidence(f: HandoffFacts, root: string): boolean {
  if (!evidenceComplete(f.evidence, root) || !Array.isArray(f.criteria) ||
      !f.criteria.length || !f.criteria.every(nonblank) ||
      !Array.isArray(f.artifacts) || !f.artifacts.every(nonblank)) return false;
  const criteria = f.criteria.map(criterionKey), evidence = f.evidence!;
  const covered = new Set(evidence.map(e => criterionKey(e.criterion)));
  if (covered.size !== evidence.length || new Set(criteria).size !== criteria.length ||
      !criteria.every(c => covered.has(c))) return false;
  const pathKey = (p: string) => {
    const normalized = relative(resolve(root), resolve(root, p));
    return process.platform === "win32" ? normalized.toLowerCase() : normalized;
  };
  const artifacts = f.artifacts.map(pathKey);
  if (new Set(artifacts).size !== artifacts.length) return false;
  return f.artifacts.every(p => !isAbsolute(p) && !/^[a-z]:/i.test(p) &&
    !p.split(/[\\/]/).some(part => part === ".." || part.toLowerCase() === ".git") &&
    evidence.some(e => e.file && pathKey(e.file.path) === pathKey(p)));
}
export function handoff(f: HandoffFacts, root=process.cwd()): Result {
  if (typeof f.requestedContinuation !== "boolean" || typeof f.operationComplete !== "boolean")
    throw new Error("Invalid handoff facts.");
  if (f.operationComplete && (f.blocked || f.unresolved))
    return {action:"stop",reason:"Requested operation has unresolved work; completion refused."};
  if (f.operationComplete && !completionEvidence(f,root))
    return {action:"stop",reason:"Completion not evidenced: declare criteria and output files, then verify each with passing evidence."};
  const disposition = evaluateBoundary(f);
  // Status is only a report; an already completed standalone request must
  // not solicit new authority or launch adjacent work.
  if (f.boundary === "read" || (f.operationComplete && !f.requestedContinuation))
    return {action:"report", reason:"Requested operation is complete or status-only; no further dispatch."};
  if (!f.operationComplete && !f.requestedContinuation && disposition.action === "continue")
    return {action:"report",reason:"Partial outcome; no continuation requested."};
  return disposition;
}
if (import.meta.main) {
  try { const facts = JSON.parse(process.argv[2]??"");
    console.log(JSON.stringify(facts.boundary === "complete" || "operationComplete" in facts ? handoff(facts) : gate(facts))); }
  catch(e) { console.error((e as Error).message); process.exitCode=2; }
}
