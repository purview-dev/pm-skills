#!/usr/bin/env bun
// pm-ship land: take a closed item's branch from push to merged and synced, on
// GitHub or Azure DevOps (ADR-027). Each run moves the pull request as far as
// it can and returns one status, so it is safe to run again:
//
//   land    push, find or open the PR, set auto-merge or auto-complete when
//           something required is pending, poll, merge when every check on
//           the head passed (required or not), then switch to the PM branch,
//           run PM sync, and delete the item branch.
//   open    push and open a verified PR, never poll to merge.
//   status  read-only: the PR's status, with no push, create, auto, or merge.
//
// Host CLIs (`gh`, `az`) run only through the Runner, so tests script them.
// Git runs directly. It never force-pushes, rebases, merges locally, bypasses
// a policy, removes a worktree, or writes the PM root (Non-interruption rule 11).
// Dependency-free: node: and bun: only.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { join, resolve } from "node:path";
import type { BlockerCode } from "../../pm-setup/scripts/recovery.ts";
import { checkReceipt, receiptRequired, recordedRulesVersion } from "../../pm-verify/scripts/receipt.ts";
import { parseOptions, pull } from "../../pm-session/references/pm-next/scripts/sync.ts";
import { azureAdapter } from "./azure.ts";
import { githubAdapter } from "./github.ts";
import {
  type Check,
  detectHost,
  EXIT,
  gate,
  type HostAdapter,
  type HostName,
  type Landing,
  parseLanding,
  parsePmBranch,
  type PrRef,
  type Runner,
  type Status,
} from "./landing.ts";

export interface LandOptions {
  root: string;
  pmRoot: string;
  waitMinutes?: number;
  intervalSeconds?: number;
  /** status mode: read only. */
  noMerge?: boolean;
  /** Publish/open only, even when repository merge policy is auto. */
  openOnly?: boolean;
}

export interface LandResult {
  status: Status;
  url?: string;
  reason?: string;
  blocker?: BlockerCode;
  failures?: Array<Check & { log?: string }>;
  notes: string[];
}

const TITLE_MAX = 120;

function git(cwd: string, args: string[]): { status: number; out: string; err: string } {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  return { status: r.status ?? 1, out: (r.stdout ?? "").trim(), err: (r.stderr ?? "").trim() };
}

/** The line of git's stderr that says what failed: a push rejection, else `error:` or `fatal:`, else the first. */
export function gitErrorLine(stderr: string): string {
  const lines = stderr.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines.find((l) => l.includes("[rejected]")) ?? lines.find((l) => /^(error|fatal):/.test(l)) ?? lines[0] ?? "failed";
}

function gitOk(cwd: string, args: string[]): string {
  const r = git(cwd, args);
  if (r.status !== 0) throw new LandFailure(`git ${args[0]}: ${gitErrorLine(r.err)}`);
  return r.out;
}

class LandFailure extends Error {}

const defaultAdapter = (host: HostName, run: Runner, cwd: string, remoteUrl?: string): HostAdapter =>
  host === "github" ? githubAdapter(run, cwd, remoteUrl) : azureAdapter(run, cwd);

const pmDir = (pmRoot: string) => pmRoot.replace(/[\\/]+$/, "");

/** ID and title from the item's `## Done` line. */
function parseDone(line: string): { id: string; title: string } {
  const m = /^- \d{4}-\d{2}-\d{2} (R-\d+) (.+?)\. (?:Milestone|Owner|Plan|Result):/.exec(line);
  if (m) return { id: m[1], title: m[2] };
  const loose = /^- \d{4}-\d{2}-\d{2} (R-\d+) ([^.]+)/.exec(line);
  return { id: loose?.[1] ?? "item", title: loose?.[2]?.trim() ?? "item" };
}

function cutAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max + 1);
  const space = cut.lastIndexOf(" ");
  return (space > 0 ? cut.slice(0, space) : text.slice(0, max)).replace(/[\s,;:]+$/, "");
}

/**
 * The PR title, which becomes the squash subject on the PM branch:
 * `<type>(<scope>): <item title> (<ID>)`, the type and scope from the first
 * commit that is not PM, spec, or plan state (else `feat`), the words from the
 * item, so it names the item rather than one task. A plainly capitalised first
 * word is lower-cased for commitlint's subject-case; `GitHub` or `API` stays.
 */
export function prTitle(subjects: string[], id: string, title: string): string {
  const subject = subjects.find((s) => !/^docs\((pm|spec|plan)\)/.test(s));
  const prefix = (subject && /^[a-z]+(\([^)]*\))?!?(?=: )/.exec(subject)?.[0]) || "feat";
  const words = title.replace(/^[A-Z][a-z]*\b/, (w) => w.toLowerCase());
  const tag = ` (${id})`;
  return `${prefix}: ${cutAtWord(words, TITLE_MAX - tag.length - prefix.length - 2)}${tag}`;
}

function prBody(root: string, pm: string, branch: string, doneLine: string): string {
  const lines = [doneLine];
  const close = git(root, ["log", "-1", "--format=%H", `-SResult: branch ${branch}`, "--", `${pm}/LOG.md`]).out;
  const now = close ? git(root, ["show", `${close}^:${pm}/NOW.md`]) : { status: 1, out: "" };
  if (now.status === 0) {
    const text = now.out.replace(/\r\n/g, "\n");
    const doneWhen = /## Done when\n\n([\s\S]*?)(?:\n\n## |\n*$)/.exec(text)?.[1]?.split("\n").filter((l) => l.startsWith("- ")) ?? [];
    if (doneWhen.length) lines.push("", "## Done when", "", ...doneWhen);
    const spec = /^- Spec: *(\S.*)$/m.exec(text)?.[1];
    const plan = /^- Plan: *(\S.*)$/m.exec(text)?.[1];
    if (spec || plan) lines.push("");
    if (spec) lines.push(`- Spec: ${spec}`);
    if (plan) lines.push(`- Plan: ${plan}`);
  }
  return lines.join("\n");
}

const same = (a: string, b: string) => {
  const norm = (p: string) => {
    const real = realpathSync(resolve(p));
    return process.platform === "win32" ? real.toLowerCase() : real;
  };
  return norm(a) === norm(b);
};

function cleanup(top: string, pmRoot: string, pmBranch: string, remote: string, branch: string, notes: string[]): void {
  git(top, ["fetch", "-q", remote, "--prune"]);
  const trees = gitOk(top, ["worktree", "list", "--porcelain"])
    .split(/\r?\n\r?\n/)
    .map((block) => ({ path: /^worktree (.+)$/m.exec(block)?.[1], branch: /^branch refs\/heads\/(.+)$/m.exec(block)?.[1] }));
  const main = trees[0]?.path ?? top;
  const pmTree = trees.find((t) => t.branch === pmBranch)?.path;
  const sync = (root: string) => {
    try {
      const result = pull(parseOptions(["--root", root, "--pm-root", pmRoot]));
      notes.push(result.message);
    } catch (e) {
      notes.push(`PM sync: ${(e as Error).message}`);
    }
  };
  if (same(main, top) && pmTree && !same(pmTree, top)) {
    // The PM branch is checked out in a linked worktree, so this one cannot switch to it.
    sync(pmTree);
    notes.push(`${pmBranch} is checked out in ${pmTree}; synced there. Switch ${top} to another branch, then git branch -D ${branch}`);
  } else if (same(main, top)) {
    gitOk(top, ["switch", "-q", pmBranch]);
    sync(top);
    const del = git(top, ["branch", "-D", branch]);
    if (del.status !== 0) notes.push(`Branch ${branch} not deleted: ${del.err.split(/\r?\n/)[0]}`);
  } else {
    sync(main);
    notes.push(`Remove ${top}: git worktree remove ${top}, then git branch -D ${branch}`);
  }
  if (git(top, ["ls-remote", "--heads", remote, branch]).out !== "") {
    const del = git(top, ["push", "-q", remote, "--delete", branch]);
    if (del.status !== 0) notes.push(`Remote branch ${branch} not deleted: ${del.err.split(/\r?\n/)[0]}`);
  }
}

export function land(
  opts: LandOptions,
  run: Runner,
  adapterFor: (host: HostName, run: Runner, cwd: string, remoteUrl?: string) => HostAdapter = defaultAdapter,
  sleep: (ms: number) => void = (ms) => Bun.sleepSync(ms),
): LandResult {
  const notes: string[] = [];
  const fail = (reason: string, blocker: BlockerCode = "unknown"): LandResult => ({ status: "error", reason, blocker, notes });
  try {
    const top = gitOk(opts.root, ["rev-parse", "--show-toplevel"]);
    const pm = pmDir(opts.pmRoot);
    const configPath = join(top, pm, "config.md");
    const config = existsSync(configPath) ? readFileSync(configPath, "utf8") : "";
    const pmBranch = parsePmBranch(config);
    const branch = gitOk(top, ["branch", "--show-current"]);
    if (!branch) return fail("detached HEAD: check out the item branch.");
    if (branch === pmBranch) return fail(`${branch} is the PM branch; pm-ship lands an item branch.`);
    const logPath = join(top, pm, "LOG.md");
    const log = existsSync(logPath) ? readFileSync(logPath, "utf8").replace(/\r\n/g, "\n") : "";
    const doneLine = log.split("\n").find((l) => l.startsWith("- ") && l.includes(`Result: branch ${branch}`));
    if (!doneLine) return fail(`no ## Done line for ${branch} in ${pm}/LOG.md: run pm-checkpoint done first.`);
    if (gitOk(top, ["status", "--porcelain"]) !== "") return fail(`${branch} has uncommitted changes; inspect ownership before any commit.`, "dirty-worktree");
    if (!opts.noMerge && recordedRulesVersion(config)===null)
      return fail(`${pm}/config.md has a missing, invalid or duplicated Rules version; assess setup before publishing.`);

    let landing: Landing;
    try {
      landing = parseLanding(config);
    } catch (e) {
      return fail(`${pm}/config.md ## Landing: ${(e as Error).message}`);
    }
    const remote = parseOptions(["--root", top, "--pm-root", opts.pmRoot]).remote;
    if (!remote) return fail("no remote: pm-ship needs the remote the PM branch tracks.");
    const remoteUrl = git(top, ["remote", "get-url", remote]).out;
    const host = landing.host !== "auto" ? landing.host : detectHost(remoteUrl);
    if (!host) return fail(`cannot tell the host from ${remote}'s URL; set Host in ${pm}/config.md ## Landing.`);
    const adapter = adapterFor(host, run, top, remoteUrl);
    const cliProblem = adapter.ensureCli();
    if (cliProblem) return fail(cliProblem, "missing-tool");

    let found = adapter.findPr(branch);
    if (found?.merged) {
      if (opts.noMerge || opts.openOnly) return { status: "merged", url: found.url, notes: [...notes, "Run pm-ship land to sync."] };
      cleanup(top, opts.pmRoot, pmBranch, remote, branch, notes);
      return { status: "merged", url: found.url, notes: [...adapter.notes, ...notes] };
    }
    if (opts.noMerge && !found) return fail(`no pull request for ${branch}.`);

    const strict = receiptRequired(config);
    const verifiedHead = strict && !opts.noMerge ? gitOk(top, ["rev-parse", "HEAD"]) : undefined;
    if (verifiedHead) {
      const id=parseDone(doneLine).id;
      const receipt=git(top,["show",`HEAD:${pm}/assurance/${id}.md`]);
      if(receipt.status!==0) return fail("Assurance gate: committed receipt missing for "+id+".", "missing-receipt");
      const errors = checkReceipt(top, pm, id, receipt.out);
      if (errors.length) return fail("Assurance gate: " + errors.join(" "), "stale-receipt");
      if(found && adapter.state(found).autoSet) adapter.disableAuto(found);
    }
    if (!opts.noMerge) {
      const upstream = git(top, ["rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}"]);
      const ahead = upstream.status === 0 ? Number(git(top, ["rev-list", "--count", "@{upstream}..HEAD"]).out) : 1;
      if (upstream.status !== 0 || ahead > 0) gitOk(top, ["push", "-q", "-u", remote, branch]);
    }

    let pr: PrRef;
    if (found) pr = { number: found.number, url: found.url };
    else {
      const { id, title } = parseDone(doneLine);
      const subjects = git(top, ["log", "--reverse", "--format=%s", `${remote}/${pmBranch}..HEAD`]).out.split(/\r?\n/).filter(Boolean);
      pr = adapter.createPr({
        base: pmBranch,
        head: branch,
        title: prTitle(subjects, id, title),
        body: prBody(top, pm, branch, doneLine),
        method: landing.mergeMethod,
      });
    }
    if ((landing.merge === "manual" || opts.openOnly) && !opts.noMerge) {
      if(verifiedHead && adapter.state(pr).headSha!==verifiedHead) return fail("PR head differs from locally verified revision.", "stale-receipt");
      return { status: "opened", url: pr.url, notes: [...adapter.notes, ...notes] };
    }

    const { notes: driveNotes = [], ...driven } = drive(adapter, pr, { landing, waitMinutes: opts.waitMinutes, intervalSeconds: opts.intervalSeconds, noMerge: opts.noMerge, expectedHead: verifiedHead }, sleep);
    notes.push(...driveNotes);
    if (driven.status === "merged") {
      if (opts.noMerge) notes.push("Run pm-ship land to sync.");
      else cleanup(top, opts.pmRoot, pmBranch, remote, branch, notes);
    }
    return { ...driven, notes: [...adapter.notes, ...notes] };
  } catch (e) {
    return fail((e as Error).message);
  }
}

export interface DriveOptions {
  landing: Landing;
  waitMinutes?: number;
  intervalSeconds?: number;
  /** status mode: read once; never set auto or merge. */
  noMerge?: boolean;
  /**
   * How long a PR with no checks reported must stay that way before it may
   * merge (default 60): checks appear seconds after a push, so an empty list
   * right after one means CI has not started, not that there is none.
   */
  settleSeconds?: number;
  /** Do not merge or enable host auto-merge for a different or unverified revision. */
  expectedHead?: string;
}

export type DriveResult = Omit<LandResult, "notes"> & { notes?: string[] };

/**
 * The poll loop for one open pull request: set auto-merge or auto-complete
 * only when something required is pending, merge with the head pinned when
 * every check on the head passed, and return the first status that needs
 * someone (or the wait running out). Host CLI failures return "error".
 */
export function drive(adapter: HostAdapter, pr: PrRef, o: DriveOptions, sleep: (ms: number) => void): DriveResult {
  const deadline = Date.now() + (o.waitMinutes ?? o.landing.checkTimeoutMinutes) * 60_000;
  const interval = (o.intervalSeconds ?? 30) * 1000;
  const settleUntil = Date.now() + (o.settleSeconds ?? 60) * 1000;
  const notes: string[] = [];
  let autoOn = false;
  let autoTried = false;
  try {
    for (;;) {
      const s = adapter.state(pr);
      const g = gate(s);
      const done = (status: Status, extra: Partial<DriveResult> = {}): DriveResult => ({ status, url: s.url, ...extra, ...(notes.length ? { notes } : {}) });
      if (g === "merged") return done("merged");
      if (o.expectedHead && s.headSha !== o.expectedHead) {
        if(s.autoSet && !o.noMerge) adapter.disableAuto(pr);
        return done("blocked",{reason:"PR head differs from locally verified revision; verify again.",blocker:"stale-receipt"});
      }
      // Strict mode cannot delegate the future merge decision to a host that
      // may observe a different head. Keep the merge explicitly SHA-pinned.
      if (o.expectedHead && s.autoSet && !o.noMerge) adapter.disableAuto(pr);
      if (g === "checks-failed") {
        if (!o.expectedHead && (s.autoSet || autoOn) && !o.noMerge) adapter.disableAuto(pr);
        const failures = s.checks.filter((c) => c.state === "failed").map((c) => ({ ...c, log: adapter.failureLog(c) }));
        return done("checks-failed", { failures, blocker: "checks-failed" });
      }
      if (g === "conflict" || g === "awaiting-review") return done(g);
      if (g === "blocked") return done("blocked", { blocker: "policy-denied", reason: s.blockedBy ?? (s.draft ? "draft" : s.state === "closed" ? "closed" : "blocked by the host") });
      if (o.noMerge) return done("pending");
      const ciNotStarted = s.checks.length === 0 && Date.now() < settleUntil;
      if (g === "merge" && !ciNotStarted) {
        const merged = adapter.merge(pr, o.landing.mergeMethod, s.headSha);
        if (!merged.ok && !merged.headMoved) return done("blocked", { reason: merged.reason });
        if (merged.ok) continue;
      }
      if (!o.expectedHead && s.requiredPending && !s.autoSet && !autoTried) {
        autoTried = true;
        try {
          adapter.enableAuto(pr, o.landing.mergeMethod);
          autoOn = true;
        } catch (e) {
          // Auto-merge is off for the repository (GitHub's default): watch and merge instead.
          notes.push(`Auto-merge not set (${(e as Error).message}); watching the checks instead.`);
        }
      }
      if (Date.now() >= deadline) return done(!o.expectedHead && (s.autoSet || autoOn) ? "auto-set" : "pending");
      sleep(interval);
    }
  } catch (e) {
    return { status: "error", url: pr.url, reason: (e as Error).message, ...(notes.length ? { notes } : {}) };
  }
}

const spawnRunner: Runner = (cmd, args, cwd) => {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  if (r.error) return { status: 127, stdout: "", stderr: r.error.message };
  return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
};

function format(result: LandResult): string {
  const head = [result.status, result.url, result.reason].filter(Boolean).join(" ");
  const failures = (result.failures ?? []).map((f) => `failed: ${f.name}${f.link ? ` ${f.link}` : ""}${f.log ? `\n${f.log}` : ""}`);
  return [head, ...failures, ...result.notes.map((n) => `note: ${n}`)].join("\n");
}

const USAGE = "usage: host.ts <land|open|status> [--root <dir>] [--pm-root planning/] [--wait <minutes>] [--interval <seconds>] [--json]";

/** The CLI's arguments, or an error: a wait or interval that is not a number would poll without end. */
export function parseCli(argv: string[]): { options: LandOptions; json: boolean } | { error: string } {
  const [command, ...rest] = argv;
  if (command !== "land" && command !== "open" && command !== "status") return { error: USAGE };
  const flag = (name: string) => {
    const index = rest.indexOf(`--${name}`);
    return index >= 0 ? (rest[index + 1] ?? "") : undefined;
  };
  const number = (name: string, unit: string): number | undefined | string => {
    const raw = flag(name);
    if (raw === undefined) return undefined;
    return /^\d+(\.\d+)?$/.test(raw) ? Number(raw) : `--${name} "${raw}" is not a number of ${unit}; ${USAGE}`;
  };
  const wait = number("wait", "minutes");
  const interval = number("interval", "seconds");
  if (typeof wait === "string") return { error: wait };
  if (typeof interval === "string") return { error: interval };
  return {
    options: { root: flag("root") || ".", pmRoot: flag("pm-root") || "planning/", waitMinutes: wait, intervalSeconds: interval, noMerge: command === "status", ...(command==="open" ? {openOnly:true} : {}) },
    json: rest.includes("--json"),
  };
}

if (import.meta.main) {
  const parsed = parseCli(process.argv.slice(2));
  if ("error" in parsed) {
    console.error(`error ${parsed.error}`);
    process.exit(EXIT.error);
  }
  const result = land(parsed.options, spawnRunner);
  console.log(parsed.json ? JSON.stringify(result, null, 2) : format(result));
  process.exit(EXIT[result.status]);
}
