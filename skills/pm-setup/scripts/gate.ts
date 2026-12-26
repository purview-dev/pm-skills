// Pure policy helper. Never reads source, state, secrets or network, or grants permission.
import { recovery, type RecoveryFacts, type RecoveryResult } from "./recovery.ts";

export type Mode = "manual" | "hybrid" | "autonomous";
export type Boundary = "read" | "operation" | "switch" | "stage" | "task" | "decision" | "complete" | "publish" | "merge" | "next";
export type Facts = { mode: Mode; boundary: Boundary; authorised: boolean; userApproved?: boolean; explicit?: boolean; safeBoundary?: boolean; blocked?: boolean; foreign?: boolean; paused?: boolean; unresolved?: boolean; batch?: boolean; taskApproval?: boolean; recovery?: RecoveryFacts };
export type Result = { action: "continue" | "ask" | "stop" | "report"; reason: string } | RecoveryResult;
export function gate(f: Facts): Result {
  if (!["manual","hybrid","autonomous"].includes(f.mode) || !["read","operation","switch","stage","task","decision","complete","publish","merge","next"].includes(f.boundary) || typeof f.authorised!=="boolean") throw new Error("Invalid mode, boundary or authorisation.");
  if (f.paused) return {action:"stop",reason:"User paused or stopped."};
  if (f.boundary==="read") return {action:"report",reason:"Read-only; no workflow writes."};
  if (f.foreign) return {action:"stop",reason:"Foreign ownership."};
  if (!f.authorised || f.unresolved) return {action:"ask",reason:"Missing scope, permission or material decision."};
  if (f.boundary==="decision" && !f.userApproved) return {action:"ask",reason:"Decision not settled."};
  if (f.boundary==="next" && !f.batch) return {action:"ask",reason:"No bounded multi-item continuation."};
  if (f.blocked || f.recovery) {
    if (!f.recovery) return {action:"stop",reason:"Unclassified blocker; establish the cause before recovery."};
    return recovery(f.mode, f.recovery);
  }
  if (f.boundary==="switch" && !f.safeBoundary) return {action:"stop",reason:"Wait for the owning workflow's safe boundary."};
  if ((f.boundary==="operation" || f.boundary==="switch") && f.explicit) return {action:"continue",reason:"Explicit scoped request; no repeat approval."};
  if (f.boundary==="switch" && !f.userApproved) return {action:"ask",reason:"Timing of the unrelated operation is unresolved."};
  if (f.boundary==="decision") return {action:"continue",reason:"Decision explicitly settled or delegated."};
  if (f.mode==="manual" && (f.boundary!=="task" || f.taskApproval) && !f.userApproved) return {action:"ask",reason:"Manual boundary confirmation."};
  return {action:"continue",reason:"Within approved scope and interaction policy."};
}
if (import.meta.main) {
  try { console.log(JSON.stringify(gate(JSON.parse(process.argv[2]??"")))); }
  catch(e) { console.error((e as Error).message); process.exitCode=2; }
}
