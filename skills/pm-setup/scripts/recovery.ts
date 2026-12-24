// Deterministic advice only: no command execution, writes or permission grants.
export const recoveryActions = {
  "dirty-worktree": "inspect-ownership-and-classify",
  "owned-dirty": "verify-and-commit-owned-paths",
  "unrelated-dirty": "preserve-and-isolate",
  "migration-overlap": "reassess-and-reconcile-owned-targets",
  "missing-receipt": "verify-and-complete",
  "stale-receipt": "reopen-and-reverify",
  "stale-export": "refresh-and-check-export",
  "format-failed": "format-and-check",
  "build-failed": "debug-and-rebuild",
  "test-failed": "debug-and-retest",
  "review-failed": "repair-and-review",
  "checks-failed": "repair-and-reverify-ci",
  "outdated-rules": "assess-and-upgrade",
  "missing-dependency": "restore-dependency",
  "missing-tool": "discover-authorised-alternative",
  "interrupted": "reconcile-checkpoint",
  "unmerged-completion": "resume-authorised-finish",
  "transient": "retry-idempotent-operation",
} as const;
export type RecoverableCode = keyof typeof recoveryActions;
export type BlockerCode = RecoverableCode | "decision-required" | "permission-required" |
  "foreign-owner" | "unsafe" | "policy-denied" | "unknown";
export type RecoveryFacts = {
  code: BlockerCode;
  // All are affirmative observations; unknown is not true.
  safe: boolean;
  scoped: boolean;
  capable: boolean;
  authorised: boolean;
  approved?: boolean;
  attempts: number;
  limit: number;
};
export type RecoveryResult = {
  action: "recover" | "ask" | "stop" | "report";
  code: BlockerCode;
  reason: string;
  remediation?: typeof recoveryActions[RecoverableCode];
};

export function recovery(mode: "manual" | "hybrid" | "autonomous", f: RecoveryFacts): RecoveryResult {
  const stop = (reason: string): RecoveryResult => ({ action: "stop", code: f.code, reason });
  if (!["manual", "hybrid", "autonomous"].includes(mode)) throw new Error("Invalid interaction mode.");
  if (!Number.isSafeInteger(f.attempts) || f.attempts < 0 ||
      !Number.isSafeInteger(f.limit) || f.limit < 0) throw new Error("Invalid recovery budget.");
  if (["foreign-owner", "unsafe", "policy-denied", "unknown"].includes(f.code))
    return stop("Do not bypass ownership, safety, policy or unknown blockers.");
  if (f.code === "decision-required" || f.code === "permission-required")
    return { action: "ask", code: f.code, reason: "Ask for the specific missing decision or permission." };
  if (!Object.hasOwn(recoveryActions, f.code)) throw new Error("Unknown blocker code.");
  const remediation = recoveryActions[f.code as RecoverableCode];
  if (f.attempts >= f.limit) return stop("Recovery budget exhausted.");
  if (f.safe !== true || f.scoped !== true) return stop("Recovery safety or ownership/scope is not established.");
  if (f.capable !== true) return stop("No available authorised recovery route.");
  if (f.authorised !== true || (mode === "manual" && f.approved !== true))
    return { action: "ask", code: f.code, remediation, reason: "Offer the exact scoped remediation for approval." };
  return { action: "recover", code: f.code, remediation, reason: "Perform remediation, verify, and re-evaluate the original boundary." };
}
