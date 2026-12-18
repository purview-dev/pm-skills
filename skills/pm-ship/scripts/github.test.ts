import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { fakeRunner, starts } from "./fake-runner.ts";
import { githubAdapter } from "./github.ts";
import { HostError } from "./landing.ts";

const view = (over: Record<string, unknown>) =>
  JSON.stringify({
    state: "OPEN",
    url: "https://github.com/o/r/pull/7",
    isDraft: false,
    mergeable: "MERGEABLE",
    mergeStateStatus: "CLEAN",
    reviewDecision: "",
    statusCheckRollup: [],
    headRefOid: "sha1",
    autoMergeRequest: null,
    ...over,
  });

describe("githubAdapter", () => {
  test("UNKNOWN mergeability (GitHub still computing it) is mergeUnknown", () => {
    for (const over of [{ mergeable: "UNKNOWN" }, { mergeStateStatus: "UNKNOWN" }]) {
      const s = githubAdapter(fakeRunner([{ match: starts("gh", "pr", "view", "7"), out: view(over) }]), ".").state({ number: 7, url: "" });
      expect(s.mergeUnknown).toBe(true);
    }
    const known = githubAdapter(fakeRunner([{ match: starts("gh", "pr", "view", "7"), out: view({}) }]), ".").state({ number: 7, url: "" });
    expect(known.mergeUnknown).toBe(false);
  });

  test("state maps a CheckRun in progress to pending and BLOCKED to requiredPending", () => {
    const run = fakeRunner([
      {
        match: starts("gh", "pr", "view", "7"),
        out: view({ mergeStateStatus: "BLOCKED", statusCheckRollup: [{ __typename: "CheckRun", name: "ci", status: "IN_PROGRESS", conclusion: "", detailsUrl: "" }] }),
      },
    ]);
    const s = githubAdapter(run, ".").state({ number: 7, url: "" });
    expect(s.checks).toEqual([{ name: "ci", state: "pending", link: undefined, runId: undefined }]);
    expect(s.requiredPending).toBe(true);
    expect(run.calls[0]).toEqual(["gh", "pr", "view", "7", "--json", "state,url,isDraft,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,headRefOid,autoMergeRequest"]);
  });

  test("state maps FAILURE, CANCELLED, TIMED_OUT, ACTION_REQUIRED to failed and reads runId", () => {
    const runs = ["FAILURE", "CANCELLED", "TIMED_OUT", "ACTION_REQUIRED", "SUCCESS", "SKIPPED", "NEUTRAL"].map((conclusion, i) => ({
      __typename: "CheckRun",
      name: `c${i}`,
      status: "COMPLETED",
      conclusion,
      detailsUrl: `https://github.com/o/r/actions/runs/10${i}/job/1`,
    }));
    const run = fakeRunner([{ match: starts("gh", "pr", "view"), out: view({ statusCheckRollup: runs }) }]);
    const s = githubAdapter(run, ".").state({ number: 7, url: "" });
    expect(s.checks.map((c) => c.state)).toEqual(["failed", "failed", "failed", "failed", "passed", "passed", "passed"]);
    expect(s.checks[0].runId).toBe("100");
  });

  test("state maps a StatusContext ERROR to failed and PENDING to pending", () => {
    const rollup = [
      { __typename: "StatusContext", context: "legacy", state: "ERROR", targetUrl: "https://ci.test/1" },
      { __typename: "StatusContext", context: "other", state: "PENDING", targetUrl: "" },
    ];
    const run = fakeRunner([{ match: starts("gh", "pr", "view"), out: view({ statusCheckRollup: rollup }) }]);
    const s = githubAdapter(run, ".").state({ number: 7, url: "" });
    expect(s.checks.map((c) => [c.name, c.state])).toEqual([["legacy", "failed"], ["other", "pending"]]);
  });

  test("state reads merged, draft, conflict, behind, review, and auto", () => {
    const run = fakeRunner([
      { match: starts("gh", "pr", "view"), out: view({ state: "MERGED" }) },
      { match: starts("gh", "pr", "view"), out: view({ isDraft: true, mergeable: "CONFLICTING", reviewDecision: "CHANGES_REQUESTED", autoMergeRequest: { enabledAt: "x" } }) },
      { match: starts("gh", "pr", "view"), out: view({ mergeStateStatus: "BEHIND", reviewDecision: "REVIEW_REQUIRED" }) },
    ]);
    const gh = githubAdapter(run, ".");
    expect(gh.state({ number: 7, url: "" }).state).toBe("merged");
    const b = gh.state({ number: 7, url: "" });
    expect([b.draft, b.conflict, b.reviewRequired, b.autoSet]).toEqual([true, true, true, true]);
    const c = gh.state({ number: 7, url: "" });
    expect([c.conflict, c.reviewRequired]).toEqual([true, true]);
  });

  test("findPr prefers an open PR, then a merged one", () => {
    const run = fakeRunner([
      { match: starts("gh", "pr", "list"), out: JSON.stringify([{ number: 3, url: "u3", state: "MERGED" }, { number: 4, url: "u4", state: "OPEN" }]) },
      { match: starts("gh", "pr", "list"), out: JSON.stringify([{ number: 2, url: "u2", state: "CLOSED" }, { number: 3, url: "u3", state: "MERGED" }]) },
      { match: starts("gh", "pr", "list"), out: "[]" },
    ]);
    const gh = githubAdapter(run, ".");
    expect(gh.findPr("feat/r-001-x")).toEqual({ number: 4, url: "u4", merged: false });
    expect(gh.findPr("feat/r-001-x")).toEqual({ number: 3, url: "u3", merged: true });
    expect(gh.findPr("feat/r-001-x")).toBeNull();
    expect(run.calls[0]).toEqual(["gh", "pr", "list", "--head", "feat/r-001-x", "--state", "all", "--limit", "5", "--json", "number,url,state"]);
  });

  test("createPr passes the body through a file and returns the number from the URL", () => {
    let body = "";
    const run = fakeRunner([
      {
        match: starts("gh", "pr", "create"),
        out: "https://github.com/o/r/pull/12\n",
        then: () => {
          const args = run.calls.at(-1)!;
          body = readFileSync(args[args.indexOf("--body-file") + 1], "utf8");
        },
      },
    ]);
    const ref = githubAdapter(run, ".").createPr({ base: "main", head: "feat/r-001-x", title: "feat: x (R-001)", body: "Body text", method: "squash" });
    expect(ref).toEqual({ number: 12, url: "https://github.com/o/r/pull/12" });
    expect(body).toBe("Body text");
    expect(run.calls[0].slice(0, 9)).toEqual(["gh", "pr", "create", "--base", "main", "--head", "feat/r-001-x", "--title", "feat: x (R-001)"]);
  });

  test("enableAuto and disableAuto use the merge method", () => {
    const run = fakeRunner([{ match: starts("gh", "pr", "merge"), repeat: true }]);
    const gh = githubAdapter(run, ".");
    gh.enableAuto({ number: 7, url: "" }, "rebase");
    gh.disableAuto({ number: 7, url: "" });
    expect(run.calls).toEqual([["gh", "pr", "merge", "7", "--auto", "--rebase"], ["gh", "pr", "merge", "7", "--disable-auto"]]);
  });

  test("merge pins the head and reports headMoved on a head refusal", () => {
    const run = fakeRunner([
      { match: starts("gh", "pr", "merge"), out: "" },
      { match: starts("gh", "pr", "merge"), status: 1, err: "GraphQL: Head branch was modified. Review and try the merge again." },
    ]);
    const gh = githubAdapter(run, ".");
    expect(gh.merge({ number: 7, url: "" }, "squash", "sha1")).toEqual({ ok: true });
    expect(run.calls[0]).toEqual(["gh", "pr", "merge", "7", "--squash", "--match-head-commit", "sha1"]);
    const refused = gh.merge({ number: 7, url: "" }, "squash", "sha1");
    expect(refused.ok).toBe(false);
    expect(refused.ok === false && refused.headMoved).toBe(true);
  });

  test("failureLog returns the last 100 lines of the failed run", () => {
    const log = Array.from({ length: 150 }, (_, i) => `line ${i}`).join("\n");
    const run = fakeRunner([{ match: starts("gh", "run", "view", "55", "--log-failed"), out: log }]);
    const gh = githubAdapter(run, ".");
    const out = gh.failureLog({ name: "ci", state: "failed", runId: "55" })!;
    expect(out.split("\n")).toHaveLength(100);
    expect(out.endsWith("line 149")).toBe(true);
    expect(gh.failureLog({ name: "x", state: "failed" })).toBeUndefined();
  });

  test("ensureCli asks gh about the remote's host only, so another host's stale login does not count", () => {
    const run = fakeRunner([{ match: starts("gh", "--version") }, { match: starts("gh", "auth", "status") }]);
    expect(githubAdapter(run, ".", "git@ghe.example.com:o/r.git").ensureCli()).toBeNull();
    expect(run.calls[1]).toEqual(["gh", "auth", "status", "--hostname", "ghe.example.com"]);
  });

  test("ensureCli reports not installed and not signed in", () => {
    expect(githubAdapter(fakeRunner([]), ".").ensureCli()).toBe("gh is not installed");
    const run = fakeRunner([
      { match: starts("gh", "--version"), out: "gh version 2" },
      { match: starts("gh", "auth", "status"), status: 1, err: "You are not logged into any GitHub hosts." },
    ]);
    expect(githubAdapter(run, ".").ensureCli()).toBe("gh is not signed in (gh auth login)");
  });

  test("a non-JSON error from gh pr view throws HostError with the first stderr line", () => {
    const run = fakeRunner([{ match: starts("gh", "pr", "view"), status: 1, err: "\nHTTP 401: Bad credentials\nmore" }]);
    expect(() => githubAdapter(run, ".").state({ number: 7, url: "" })).toThrow(new HostError("gh pr view: HTTP 401: Bad credentials"));
  });
});
