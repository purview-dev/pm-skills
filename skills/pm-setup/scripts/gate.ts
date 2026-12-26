// Pure policy helper. Never reads source, state, secrets or network, or grants permission.
import { recovery, type RecoveryFacts, type RecoveryResult } from "./recovery.ts";

export type Mode = "manual" | "hybrid" | "autonomous";
export type Boundary = "read" | "operation" | "switch" | "stage" | "task" | "decision" | "complete" | "publish" | "merge" | "next";
export type Facts = { mode: Mode; boundary: Boundary; authorised: boolean; userApproved?: boolean; explicit?: boolean; safeBoundary?: boolean; blocked?: boolean; foreign?: boolean; paused?: boolean; unresolved?: boolean; batch?: boolean; taskApproval?: boolean; recovery?: RecoveryFacts };
export type Result = { action: "continue" | "ask" | "stop" | "report"; reason: string } | RecoveryResult;
export function gate(f: Facts): Result {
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
  if (f.boundary==="decision" && !f.userApproved) return {action:"ask",reason:"Decision not settled."};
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
export type HandoffFacts = Facts & { requestedContinuation: boolean; operationComplete: boolean };
export function handoff(f: HandoffFacts): Result {
  if (typeof f.requestedContinuation !== "boolean" || typeof f.operationComplete !== "boolean")
    throw new Error("Invalid handoff facts.");
  const disposition = gate(f);
  // Status is only a report; an already completed standalone request must
  // not solicit new authority or launch adjacent work.
  if (f.boundary === "read" || (f.operationComplete && !f.requestedContinuation))
    return {action:"report", reason:"Requested operation is complete or status-only; no further dispatch."};
  return disposition;
}
if (import.meta.main) {
  try { const facts = JSON.parse(process.argv[2]??"");
    console.log(JSON.stringify("operationComplete" in facts ? handoff(facts) : gate(facts))); }
  catch(e) { console.error((e as Error).message); process.exitCode=2; }
}
