// GitHub adapter for pm-ship: every call goes through the `gh` CLI, passed in
// as a Runner so tests answer it with scripted output (ADR-027).

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Check, firstLine, type HostAdapter, HostError, type MergeMethod, type PrRef, type PrState, remoteHost, type Runner } from "./landing.ts";

const VIEW_FIELDS = "state,url,isDraft,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,headRefOid,autoMergeRequest";
const PASSED = new Set(["SUCCESS", "NEUTRAL", "SKIPPED"]);

interface RollupEntry {
  __typename?: string;
  name?: string;
  status?: string;
  conclusion?: string;
  detailsUrl?: string;
  context?: string;
  state?: string;
  targetUrl?: string;
}

function toCheck(entry: RollupEntry): Check {
  if (entry.__typename === "StatusContext" || entry.context !== undefined) {
    const state = entry.state === "SUCCESS" ? "passed" : entry.state === "PENDING" || entry.state === "EXPECTED" ? "pending" : "failed";
    return { name: entry.context ?? "status", state, link: entry.targetUrl || undefined, runId: undefined };
  }
  const state = entry.status !== "COMPLETED" ? "pending" : PASSED.has(entry.conclusion ?? "") ? "passed" : "failed";
  const link = entry.detailsUrl || undefined;
  const runId = link ? /\/actions\/runs\/(\d+)/.exec(link)?.[1] : undefined;
  return { name: entry.name ?? "check", state, link, runId };
}

export function githubAdapter(run: Runner, cwd: string, remoteUrl?: string): HostAdapter {
  const gh = (args: string[]) => run("gh", args, cwd);
  const must = (args: string[]): string => {
    const r = gh(args);
    if (r.status !== 0) throw new HostError(`gh ${args.slice(0, 2).join(" ")}: ${firstLine(r.stderr || r.stdout)}`);
    return r.stdout;
  };
  const json = <T>(args: string[]): T => {
    const out = must(args);
    try {
      return JSON.parse(out) as T;
    } catch {
      throw new HostError(`gh ${args.slice(0, 2).join(" ")}: ${firstLine(out)}`);
    }
  };

  return {
    name: "github",
    notes: [],

    ensureCli() {
      if (gh(["--version"]).status !== 0) return "gh is not installed";
      // Only the remote's host: gh fails `auth status` when any configured host has a bad token.
      const host = remoteUrl ? remoteHost(remoteUrl) : null;
      if (gh(["auth", "status", ...(host ? ["--hostname", host] : [])]).status !== 0) return `gh is not signed in${host ? ` to ${host}` : ""} (gh auth login)`;
      return null;
    },

    findPr(branch) {
      const prs = json<Array<{ number: number; url: string; state: string }>>(["pr", "list", "--head", branch, "--state", "all", "--limit", "5", "--json", "number,url,state"]);
      const pick = prs.find((p) => p.state === "OPEN") ?? prs.find((p) => p.state === "MERGED");
      return pick ? { number: pick.number, url: pick.url, merged: pick.state === "MERGED" } : null;
    },

    createPr({ base, head, title, body }) {
      const dir = mkdtempSync(join(tmpdir(), "pm-ship-"));
      try {
        const file = join(dir, "body.md");
        writeFileSync(file, body);
        const url = must(["pr", "create", "--base", base, "--head", head, "--title", title, "--body-file", file]).trim().split(/\r?\n/).at(-1)!;
        const number = Number(/\/pull\/(\d+)/.exec(url)?.[1]);
        if (!number) throw new HostError(`gh pr create: no pull request URL in "${url}"`);
        return { number, url };
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },

    state(pr: PrRef): PrState {
      const v = json<{
        state: string;
        url: string;
        isDraft: boolean;
        mergeable: string;
        mergeStateStatus: string;
        reviewDecision: string;
        statusCheckRollup: RollupEntry[] | null;
        headRefOid: string;
        autoMergeRequest: unknown;
      }>(["pr", "view", String(pr.number), "--json", VIEW_FIELDS]);
      return {
        number: pr.number,
        url: v.url,
        state: v.state === "MERGED" ? "merged" : v.state === "CLOSED" ? "closed" : "open",
        draft: v.isDraft,
        headSha: v.headRefOid,
        conflict: v.mergeable === "CONFLICTING" || v.mergeStateStatus === "BEHIND",
        reviewRequired: v.reviewDecision === "REVIEW_REQUIRED" || v.reviewDecision === "CHANGES_REQUESTED",
        requiredPending: v.mergeStateStatus === "BLOCKED",
        mergeUnknown: v.mergeable === "UNKNOWN" || v.mergeStateStatus === "UNKNOWN",
        autoSet: v.autoMergeRequest !== null && v.autoMergeRequest !== undefined,
        checks: (v.statusCheckRollup ?? []).map(toCheck),
      };
    },

    enableAuto(pr, method: MergeMethod) {
      must(["pr", "merge", String(pr.number), "--auto", `--${method}`]);
    },

    disableAuto(pr) {
      must(["pr", "merge", String(pr.number), "--disable-auto"]);
    },

    merge(pr, method, headSha) {
      const r = gh(["pr", "merge", String(pr.number), `--${method}`, "--match-head-commit", headSha]);
      if (r.status === 0) return { ok: true };
      const reason = firstLine(r.stderr || r.stdout);
      return { ok: false, headMoved: /head/i.test(reason), reason };
    },

    failureLog(check) {
      if (!check.runId) return undefined;
      const r = gh(["run", "view", check.runId, "--log-failed"]);
      if (r.status !== 0) return undefined;
      return r.stdout.replace(/\s+$/, "").split(/\r?\n/).slice(-100).join("\n");
    },
  };
}
