// pm-ship's shared, pure parts: the `## Landing` config, host detection from
// a remote URL, the pull request model both host adapters map to, and the
// merge gate (ADR-027). Dependency-free: no imports.

export type HostName = "github" | "azure-devops";

export type Status =
  | "merged"
  | "opened"
  | "auto-set"
  | "pending"
  | "awaiting-review"
  | "checks-failed"
  | "conflict"
  | "blocked"
  | "error";

export const EXIT: Record<Status, number> = {
  merged: 0,
  opened: 0,
  "auto-set": 0,
  pending: 0,
  error: 1,
  "awaiting-review": 2,
  "checks-failed": 3,
  conflict: 4,
  blocked: 5,
};

export type MergeMethod = "squash" | "merge" | "rebase";

export interface Landing {
  host: "auto" | HostName;
  merge: "manual" | "auto";
  mergeMethod: MergeMethod;
  fixAttempts: number;
  checkTimeoutMinutes: number;
}

/** An invalid `## Landing` value; the message names the key. */
export class LandingError extends Error {}

/** A host CLI failure; the message is the CLI's first stderr line. */
export class HostError extends Error {}

const DEFAULTS: Landing = { host: "auto", merge: "manual", mergeMethod: "squash", fixAttempts: 2, checkTimeoutMinutes: 30 };

/** The `- Key: value` bullets of one `## <name>` section, keyed by lower-case key. */
function sectionBullets(text: string, name: string): Map<string, string> {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((line) => line.trim() === `## ${name}`);
  const bullets = new Map<string, string>();
  if (start === -1) return bullets;
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,2} /.test(line)) break;
    const match = /^- ([^:]+):\s*(.*)$/.exec(line.trim());
    if (match) bullets.set(match[1].trim().toLowerCase(), match[2].trim());
  }
  return bullets;
}

function oneOf<T extends string>(key: string, value: string | undefined, allowed: readonly T[], fallback: T): T {
  if (value === undefined || value === "") return fallback;
  if ((allowed as readonly string[]).includes(value)) return value as T;
  throw new LandingError(`${key} "${value}" is not ${allowed.join(", ")}.`);
}

export function parseLanding(configText: string): Landing {
  const b = sectionBullets(configText, "Landing");
  const attempts = b.get("fix attempts");
  const timeout = b.get("check timeout");
  if (attempts !== undefined && !/^\d+$/.test(attempts)) throw new LandingError(`Fix attempts "${attempts}" is not a whole number.`);
  const timeoutMatch = timeout === undefined ? null : /^(\d+) minutes?$/.exec(timeout);
  if (timeout !== undefined && !timeoutMatch) throw new LandingError(`Check timeout "${timeout}" is not "<n> minutes".`);
  return {
    host: oneOf("Host", b.get("host"), ["auto", "github", "azure-devops"] as const, DEFAULTS.host),
    merge: oneOf("Merge", b.get("merge"), ["manual", "auto"] as const, DEFAULTS.merge),
    mergeMethod: oneOf("Merge method", b.get("merge method"), ["squash", "merge", "rebase"] as const, DEFAULTS.mergeMethod),
    fixAttempts: attempts === undefined ? DEFAULTS.fixAttempts : Number(attempts),
    checkTimeoutMinutes: timeoutMatch ? Number(timeoutMatch[1]) : DEFAULTS.checkTimeoutMinutes,
  };
}

export function parsePmBranch(configText: string): string {
  const branch = sectionBullets(configText, "Commits").get("pm branch");
  return branch ? branch.replace(/`/g, "") : "main";
}

/** The host name in a remote URL (https, ssh://, or scp-style git@host:path), lower case; null for a local path. */
export function remoteHost(remoteUrl: string): string | null {
  const url = remoteUrl.trim();
  const host = /^[a-z+]+:\/\/(?:[^@/]+@)?([^/:]+)/i.exec(url)?.[1] ?? /^[^@/]+@([^:]+):/.exec(url)?.[1];
  return host ? host.toLowerCase() : null;
}

export function detectHost(remoteUrl: string): HostName | null {
  const h = remoteHost(remoteUrl);
  if (!h) return null;
  if (h === "github.com") return "github";
  if (h === "dev.azure.com" || h === "ssh.dev.azure.com" || h.endsWith(".visualstudio.com")) return "azure-devops";
  return null;
}

export interface Check {
  name: string;
  state: "pending" | "passed" | "failed";
  link?: string;
  runId?: string;
}

export interface PrRef {
  number: number;
  url: string;
}

export interface PrState extends PrRef {
  state: "open" | "merged" | "closed";
  draft: boolean;
  headSha: string;
  conflict: boolean;
  reviewRequired: boolean;
  requiredPending: boolean;
  autoSet: boolean;
  checks: Check[];
  /** The host has not computed mergeability yet (GitHub UNKNOWN, Azure DevOps queued). */
  mergeUnknown?: boolean;
  /** A blocking policy that is neither a check nor a review and is not satisfied. */
  blockedBy?: string;
}

export type Gate = "merged" | "blocked" | "conflict" | "checks-failed" | "awaiting-review" | "pending" | "merge";

/** The merge gate: every check on the head passed, required or not (user, 2026-12-18). */
export function gate(s: PrState): Gate {
  if (s.state === "merged") return "merged";
  if (s.state === "closed" || s.draft || s.blockedBy) return "blocked";
  if (s.conflict) return "conflict";
  if (s.checks.some((c) => c.state === "failed")) return "checks-failed";
  if (s.reviewRequired) return "awaiting-review";
  if (s.requiredPending || s.mergeUnknown || s.checks.some((c) => c.state === "pending")) return "pending";
  return "merge";
}

export type Runner = (cmd: string, args: string[], cwd: string) => { status: number; stdout: string; stderr: string };

export interface HostAdapter {
  name: HostName;
  /** null when ready, else the reason the CLI cannot be used. */
  ensureCli(): string | null;
  findPr(branch: string): (PrRef & { merged: boolean }) | null;
  createPr(p: { base: string; head: string; title: string; body: string; method: MergeMethod }): PrRef;
  state(pr: PrRef): PrState;
  enableAuto(pr: PrRef, method: MergeMethod): void;
  disableAuto(pr: PrRef): void;
  merge(pr: PrRef, method: MergeMethod, headSha: string): { ok: true } | { ok: false; headMoved: boolean; reason: string };
  failureLog(check: Check): string | undefined;
  /** Notes for the output (for example a merge method the host maps). */
  notes: string[];
}

/** First non-empty line of a CLI's stderr (or stdout), for an error message. */
export function firstLine(text: string): string {
  return text.split(/\r?\n/).map((l) => l.trim()).find((l) => l !== "") ?? "no output";
}
