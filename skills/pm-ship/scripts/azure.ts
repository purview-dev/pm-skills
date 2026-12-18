// Azure DevOps adapter for pm-ship: every call goes through `az repos` and
// `az pipelines` (the azure-devops extension), passed in as a Runner so tests
// answer it with scripted output (ADR-027). Pipeline runs on the head commit
// count as checks even when no policy attaches them, so the merge gate sees
// every check (user, 2026-12-18).

import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Check, firstLine, type HostAdapter, HostError, type MergeMethod, type PrRef, type PrState, type Runner } from "./landing.ts";

const REVIEWER_POLICIES = new Set(["Minimum number of reviewers", "Required reviewers"]);
/** Policies that report a build or an external status: the only ones that count as checks. */
const CHECK_POLICIES = new Set(["Build", "Status"]);
const REBASE_NOTE = "Azure DevOps through az supports squash and merge; rebase lands as a merge commit.";

interface PrJson {
  pullRequestId: number;
  status: string;
  isDraft?: boolean;
  mergeStatus?: string;
  sourceRefName?: string;
  lastMergeSourceCommit?: { commitId: string };
  autoCompleteSetBy?: unknown;
  repository?: { webUrl?: string };
}

interface PolicyJson {
  status: string;
  configuration?: { isBlocking?: boolean; type?: { displayName?: string } };
  context?: { buildId?: number };
}

interface RunJson {
  id: number;
  definition?: { name?: string };
  status?: string;
  result?: string | null;
  sourceVersion?: string;
  triggerInfo?: Record<string, string>;
  _links?: { web?: { href?: string } };
}

const prUrl = (p: PrJson) => `${p.repository?.webUrl ?? ""}/pullrequest/${p.pullRequestId}`;

export function azureAdapter(run: Runner, cwd: string): HostAdapter {
  const notes: string[] = [];
  const az = (args: string[]) => run("az", args, cwd);
  const json = <T>(args: string[]): T => {
    const full = [...args, "-o", "json"];
    const r = az(full);
    const where = `az ${args.slice(0, 2).join(" ")}`;
    if (r.status !== 0) throw new HostError(`${where}: ${firstLine(r.stderr || r.stdout)}`);
    try {
      return JSON.parse(r.stdout) as T;
    } catch {
      throw new HostError(`${where}: ${firstLine(r.stdout)}`);
    }
  };
  const squash = (method: MergeMethod) => {
    if (method === "rebase" && !notes.includes(REBASE_NOTE)) notes.push(REBASE_NOTE);
    return method === "squash" ? "true" : "false";
  };
  const show = (pr: PrRef) => json<PrJson>(["repos", "pr", "show", "--id", String(pr.number)]);

  return {
    name: "azure-devops",
    notes,

    ensureCli() {
      if (az(["--version"]).status !== 0) return "az is not installed";
      if (az(["extension", "show", "--name", "azure-devops"]).status !== 0) return "the azure-devops extension is not installed (az extension add --name azure-devops)";
      if (az(["account", "show"]).status !== 0) return "az is not signed in (az login)";
      return null;
    },

    findPr(branch) {
      const prs = json<PrJson[]>(["repos", "pr", "list", "--source-branch", branch, "--status", "all", "--top", "5"]);
      const pick = prs.find((p) => p.status === "active") ?? prs.find((p) => p.status === "completed");
      return pick ? { number: pick.pullRequestId, url: prUrl(pick), merged: pick.status === "completed" } : null;
    },

    createPr({ base, head, title, body, method }) {
      // On Windows az is a .cmd shim, and Bun refuses a .cmd argument holding a
      // newline or a cmd.exe special character (& % " | < > ^), so the free text
      // goes through files that az reads with its @file syntax.
      const dir = mkdtempSync(join(tmpdir(), "pm-ship-"));
      try {
        const titleFile = join(dir, "title.txt");
        const bodyFile = join(dir, "description.md");
        writeFileSync(titleFile, title);
        writeFileSync(bodyFile, body);
        const p = json<PrJson>([
          "repos", "pr", "create",
          "--source-branch", head,
          "--target-branch", base,
          "--title", `@${titleFile}`,
          "--description", `@${bodyFile}`,
          "--delete-source-branch", "true",
          "--squash", squash(method),
        ]);
        return { number: p.pullRequestId, url: prUrl(p) };
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },

    state(pr: PrRef): PrState {
      const p = show(pr);
      const head = p.lastMergeSourceCommit?.commitId ?? "";
      const branch = p.sourceRefName ?? "";
      const policies = json<PolicyJson[]>(["repos", "pr", "policy", "list", "--id", String(pr.number)]);
      const checks: Check[] = [];
      const seenBuilds = new Set<number>();
      let reviewRequired = false;
      let requiredPending = false;
      let blockedBy: string | undefined;
      for (const policy of policies) {
        const name = policy.configuration?.type?.displayName ?? "policy";
        const blocking = policy.configuration?.isBlocking !== false;
        if (REVIEWER_POLICIES.has(name)) {
          if (blocking && policy.status !== "approved") reviewRequired = true;
          continue;
        }
        if (policy.status === "notApplicable" || (policy.status === "approved" && !CHECK_POLICIES.has(name))) continue;
        if (policy.status === "broken") {
          // A misconfigured policy never finishes: waiting on it would only time out.
          if (blocking) blockedBy ??= name;
          continue;
        }
        if (!CHECK_POLICIES.has(name)) {
          // Work item linking, comment requirements, and the like: no code fix satisfies them.
          if (!blocking) continue;
          if (policy.status === "rejected") blockedBy ??= name;
          else requiredPending = true;
          continue;
        }
        if (policy.context?.buildId) seenBuilds.add(policy.context.buildId);
        const state = policy.status === "approved" ? "passed" : policy.status === "rejected" ? "failed" : "pending";
        if (state === "pending" && blocking) requiredPending = true;
        checks.push({ name, state });
      }
      const runs = [
        ...json<RunJson[]>(["pipelines", "runs", "list", "--branch", `refs/pull/${pr.number}/merge`, "--top", "20"]),
        ...(branch ? json<RunJson[]>(["pipelines", "runs", "list", "--branch", branch, "--top", "20"]) : []),
      ];
      for (const r of runs) {
        if (seenBuilds.has(r.id)) continue;
        if (r.sourceVersion !== head && r.triggerInfo?.["pr.sourceSha"] !== head) continue;
        seenBuilds.add(r.id);
        const state = r.status !== "completed" ? "pending" : r.result === "failed" || r.result === "canceled" ? "failed" : "passed";
        checks.push({ name: r.definition?.name ?? `run ${r.id}`, state, link: r._links?.web?.href });
      }
      return {
        number: pr.number,
        url: prUrl(p),
        state: p.status === "completed" ? "merged" : p.status === "abandoned" ? "closed" : "open",
        draft: p.isDraft === true,
        headSha: head,
        conflict: p.mergeStatus === "conflicts",
        mergeUnknown: p.mergeStatus === "queued",
        reviewRequired,
        requiredPending,
        autoSet: p.autoCompleteSetBy !== null && p.autoCompleteSetBy !== undefined,
        checks,
        ...(blockedBy ? { blockedBy } : {}),
      };
    },

    enableAuto(pr, method) {
      json(["repos", "pr", "update", "--id", String(pr.number), "--auto-complete", "true", "--delete-source-branch", "true", "--squash", squash(method)]);
    },

    disableAuto(pr) {
      json(["repos", "pr", "update", "--id", String(pr.number), "--auto-complete", "false"]);
    },

    merge(pr, method, headSha) {
      const current = show(pr).lastMergeSourceCommit?.commitId;
      if (current !== headSha) return { ok: false, headMoved: true, reason: `head moved to ${current}` };
      try {
        json(["repos", "pr", "update", "--id", String(pr.number), "--status", "completed", "--delete-source-branch", "true", "--squash", squash(method)]);
        return { ok: true };
      } catch (e) {
        return { ok: false, headMoved: false, reason: (e as Error).message };
      }
    },

    failureLog() {
      return undefined;
    },
  };
}
