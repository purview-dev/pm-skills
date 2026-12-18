import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { azureAdapter } from "./azure.ts";
import { fakeRunner, starts } from "./fake-runner.ts";
import { HostError } from "./landing.ts";

const show = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    pullRequestId: 9,
    status: "active",
    isDraft: false,
    mergeStatus: "succeeded",
    sourceRefName: "refs/heads/feat/r-001-x",
    lastMergeSourceCommit: { commitId: "head1" },
    autoCompleteSetBy: null,
    repository: { webUrl: "https://dev.azure.com/org/proj/_git/repo" },
    ...over,
  });

const policy = (displayName: string, status: string, isBlocking = true, buildId?: number) => ({
  status,
  configuration: { isBlocking, type: { displayName } },
  context: buildId ? { buildId } : {},
});

const stateScript = (opts: { show?: string; policies?: unknown[]; prRuns?: unknown[]; branchRuns?: unknown[] }) => [
  { match: starts("az", "repos", "pr", "show"), out: opts.show ?? show() },
  { match: starts("az", "repos", "pr", "policy", "list"), out: JSON.stringify(opts.policies ?? []) },
  { match: (c: string, a: string[]) => c === "az" && a[0] === "pipelines" && a.includes("refs/pull/9/merge"), out: JSON.stringify(opts.prRuns ?? []) },
  { match: (c: string, a: string[]) => c === "az" && a[0] === "pipelines" && a.includes("refs/heads/feat/r-001-x"), out: JSON.stringify(opts.branchRuns ?? []) },
];

const pr = { number: 9, url: "" };

describe("azureAdapter", () => {
  test("a reviewer policy not approved sets reviewRequired", () => {
    const run = fakeRunner(stateScript({ policies: [policy("Minimum number of reviewers", "queued"), policy("Required reviewers", "approved")] }));
    const s = azureAdapter(run, ".").state(pr);
    expect(s.reviewRequired).toBe(true);
    expect(s.checks).toEqual([]);
    expect(run.calls[0]).toEqual(["az", "repos", "pr", "show", "--id", "9", "-o", "json"]);
  });

  test("a blocking build policy running sets requiredPending and a pending check", () => {
    const run = fakeRunner(stateScript({ policies: [policy("Build", "running", true, 501)] }));
    const s = azureAdapter(run, ".").state(pr);
    expect(s.requiredPending).toBe(true);
    expect(s.checks.map((c) => [c.name, c.state])).toEqual([["Build", "pending"]]);
  });

  test("an optional build policy rejected is a failed check, and an approved status policy is passed", () => {
    const run = fakeRunner(stateScript({ policies: [policy("Build", "rejected", false, 502), policy("Status", "approved")] }));
    const s = azureAdapter(run, ".").state(pr);
    expect(s.checks.map((c) => c.state)).toEqual(["failed", "passed"]);
    expect(s.requiredPending).toBe(false);
  });

  test("a blocking policy that is not a build or status is no check: rejected blocks with its name, queued is pending", () => {
    const rejected = azureAdapter(fakeRunner(stateScript({ policies: [policy("Work item linking", "rejected"), policy("Comment requirements", "approved")] })), ".").state(pr);
    expect(rejected.checks).toEqual([]);
    expect(rejected.blockedBy).toBe("Work item linking");
    const queued = azureAdapter(fakeRunner(stateScript({ policies: [policy("Comment requirements", "queued")] })), ".").state(pr);
    expect(queued.checks).toEqual([]);
    expect(queued.blockedBy).toBeUndefined();
    expect(queued.requiredPending).toBe(true);
    const optional = azureAdapter(fakeRunner(stateScript({ policies: [policy("Work item linking", "rejected", false)] })), ".").state(pr);
    expect(optional.blockedBy).toBeUndefined();
  });

  test("a broken build policy blocks rather than waits", () => {
    const s = azureAdapter(fakeRunner(stateScript({ policies: [policy("Build", "broken", true, 503)] })), ".").state(pr);
    expect(s.blockedBy).toBe("Build");
  });

  test("a merge status still queued is unknown mergeability", () => {
    const s = azureAdapter(fakeRunner(stateScript({ show: show({ mergeStatus: "queued" }) })), ".").state(pr);
    expect(s.mergeUnknown).toBe(true);
  });

  test("a pipeline run on the head that is not a policy counts: running is pending, failed is failed", () => {
    const run = fakeRunner([
      ...stateScript({
        prRuns: [{ id: 601, definition: { name: "ci" }, status: "inProgress", result: null, sourceVersion: "merge1", triggerInfo: { "pr.sourceSha": "head1" }, _links: { web: { href: "https://b/601" } } }],
        branchRuns: [{ id: 602, definition: { name: "lint" }, status: "completed", result: "failed", sourceVersion: "head1" }],
      }),
    ]);
    const s = azureAdapter(run, ".").state(pr);
    expect(s.checks.map((c) => [c.name, c.state, c.link])).toEqual([
      ["ci", "pending", "https://b/601"],
      ["lint", "failed", undefined],
    ]);
  });

  test("a pipeline run for another commit, or one a policy already reports, is ignored", () => {
    const run = fakeRunner(
      stateScript({
        policies: [policy("Build", "approved", true, 700)],
        branchRuns: [
          { id: 700, definition: { name: "ci" }, status: "completed", result: "succeeded", sourceVersion: "head1" },
          { id: 701, definition: { name: "old" }, status: "completed", result: "failed", sourceVersion: "old0" },
        ],
      }),
    );
    expect(azureAdapter(run, ".").state(pr).checks.map((c) => c.name)).toEqual(["Build"]);
  });

  test("state maps completed, abandoned, draft, conflicts, and auto-complete", () => {
    const gh = (s: string) => azureAdapter(fakeRunner(stateScript({ show: s })), ".").state(pr);
    expect(gh(show({ status: "completed" })).state).toBe("merged");
    expect(gh(show({ status: "abandoned" })).state).toBe("closed");
    const s = gh(show({ isDraft: true, mergeStatus: "conflicts", autoCompleteSetBy: { id: "u" } }));
    expect([s.draft, s.conflict, s.autoSet, s.headSha, s.url]).toEqual([true, true, true, "head1", "https://dev.azure.com/org/proj/_git/repo/pullrequest/9"]);
  });

  test("findPr prefers active, then completed", () => {
    const list = (...items: unknown[]) => JSON.stringify(items);
    const item = (id: number, status: string) => ({ pullRequestId: id, status, repository: { webUrl: "https://w" } });
    const run = fakeRunner([
      { match: starts("az", "repos", "pr", "list"), out: list(item(1, "completed"), item(2, "active")) },
      { match: starts("az", "repos", "pr", "list"), out: list(item(1, "abandoned"), item(3, "completed")) },
      { match: starts("az", "repos", "pr", "list"), out: "[]" },
    ]);
    const az = azureAdapter(run, ".");
    expect(az.findPr("feat/r-001-x")).toEqual({ number: 2, url: "https://w/pullrequest/2", merged: false });
    expect(az.findPr("feat/r-001-x")).toEqual({ number: 3, url: "https://w/pullrequest/3", merged: true });
    expect(az.findPr("feat/r-001-x")).toBeNull();
    expect(run.calls[0]).toEqual(["az", "repos", "pr", "list", "--source-branch", "feat/r-001-x", "--status", "all", "--top", "5", "-o", "json"]);
  });

  test("createPr passes the title and description as @files, deletes the source branch, and squashes only for squash", () => {
    const created = JSON.stringify({ pullRequestId: 9, repository: { webUrl: "https://w" } });
    const files: string[] = [];
    const read = (args: string[]) => {
      for (const flag of ["--title", "--description"]) files.push(readFileSync(args[args.indexOf(flag) + 1]!.slice(1), "utf8"));
      return created;
    };
    const run = fakeRunner([
      { match: starts("az", "repos", "pr", "create"), out: read },
      { match: starts("az", "repos", "pr", "create"), out: created },
    ]);
    const az = azureAdapter(run, ".");
    const body = '- 2026-12-18 R-001 X. Result: branch b.\n\n## Done when\n\n- `a | b` & "c" <url> 100%';
    expect(az.createPr({ base: "main", head: "feat/r-001-x", title: 'feat: a & "b" (R-001)', body, method: "squash" })).toEqual({ number: 9, url: "https://w/pullrequest/9" });
    az.createPr({ base: "main", head: "feat/r-001-x", title: "t", body: "b", method: "merge" });
    const call = run.calls[0]!;
    expect(call.slice(0, 8)).toEqual(["az", "repos", "pr", "create", "--source-branch", "feat/r-001-x", "--target-branch", "main"]);
    expect(call[call.indexOf("--title") + 1]).toStartWith("@");
    expect(call[call.indexOf("--description") + 1]).toStartWith("@");
    // Bun refuses a .cmd argument holding a cmd.exe special character or a newline; none reaches argv.
    for (const arg of call) expect(arg).not.toMatch(/[&%"|<>^\r\n]/);
    expect(files).toEqual(['feat: a & "b" (R-001)', body]);
    expect(call.slice(-6)).toEqual(["--delete-source-branch", "true", "--squash", "true", "-o", "json"]);
    expect(run.calls[1]).toContain("false");
  });

  test("rebase lands as a merge commit with a note", () => {
    const run = fakeRunner([{ match: starts("az", "repos", "pr", "update"), out: "{}" }]);
    const az = azureAdapter(run, ".");
    az.enableAuto(pr, "rebase");
    expect(run.calls[0]).toEqual(["az", "repos", "pr", "update", "--id", "9", "--auto-complete", "true", "--delete-source-branch", "true", "--squash", "false", "-o", "json"]);
    expect(az.notes).toEqual(["Azure DevOps through az supports squash and merge; rebase lands as a merge commit."]);
  });

  test("merge completes the PR, and reports headMoved when the head changed", () => {
    const run = fakeRunner([
      { match: starts("az", "repos", "pr", "show"), out: show() },
      { match: starts("az", "repos", "pr", "update"), out: "{}" },
      { match: starts("az", "repos", "pr", "show"), out: show({ lastMergeSourceCommit: { commitId: "head2" } }) },
    ]);
    const az = azureAdapter(run, ".");
    expect(az.merge(pr, "squash", "head1")).toEqual({ ok: true });
    expect(run.calls[1]).toEqual(["az", "repos", "pr", "update", "--id", "9", "--status", "completed", "--delete-source-branch", "true", "--squash", "true", "-o", "json"]);
    const moved = az.merge(pr, "squash", "head1");
    expect(moved.ok === false && moved.headMoved).toBe(true);
    expect(run.calls).toHaveLength(3);
  });

  test("disableAuto turns auto-complete off", () => {
    const run = fakeRunner([{ match: starts("az", "repos", "pr", "update"), out: "{}" }]);
    azureAdapter(run, ".").disableAuto(pr);
    expect(run.calls[0]).toEqual(["az", "repos", "pr", "update", "--id", "9", "--auto-complete", "false", "-o", "json"]);
  });

  test("ensureCli names the missing piece", () => {
    expect(azureAdapter(fakeRunner([]), ".").ensureCli()).toBe("az is not installed");
    const noExt = fakeRunner([{ match: starts("az", "--version"), out: "azure-cli 2" }, { match: starts("az", "extension", "show"), status: 1 }]);
    expect(azureAdapter(noExt, ".").ensureCli()).toBe("the azure-devops extension is not installed (az extension add --name azure-devops)");
    const noLogin = fakeRunner([
      { match: starts("az", "--version"), out: "azure-cli 2" },
      { match: starts("az", "extension", "show"), out: "{}" },
      { match: starts("az", "account", "show"), status: 1 },
    ]);
    expect(azureAdapter(noLogin, ".").ensureCli()).toBe("az is not signed in (az login)");
  });

  test("a non-JSON error from az throws HostError with the first stderr line", () => {
    const run = fakeRunner([{ match: starts("az", "repos", "pr", "show"), status: 1, err: "ERROR: TF401019: The Git repository does not exist.\nmore" }]);
    expect(() => azureAdapter(run, ".").state(pr)).toThrow(new HostError("az repos pr: ERROR: TF401019: The Git repository does not exist."));
  });
});
