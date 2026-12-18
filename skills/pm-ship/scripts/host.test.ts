import { describe, expect, test } from "bun:test";
import { fakeRunner, starts } from "./fake-runner.ts";
import { fakes, github } from "./host-fakes.ts";
import { azureAdapter } from "./azure.ts";
import { githubAdapter } from "./github.ts";
import { drive, parseCli } from "./host.ts";
import { type HostName, type Landing, parseLanding } from "./landing.ts";

const AUTO: Landing = { ...parseLanding(""), merge: "auto" };
const noSleep = () => {};
const adapter = (host: HostName, run: ReturnType<typeof fakeRunner>) => (host === "github" ? githubAdapter(run, ".") : azureAdapter(run, "."));
const prOf = (host: HostName) => (host === "github" ? { number: 7, url: github.url } : { number: 9, url: fakes["azure-devops"].url });
const isAutoOn = (c: string[]) => c.includes("--auto") || (c.includes("--auto-complete") && c.includes("true") && !c.includes("completed"));
const isAutoOff = (c: string[]) => c.includes("--disable-auto") || (c.includes("--auto-complete") && c.includes("false"));
const isMerge = (c: string[]) => c.includes("--match-head-commit") || c.includes("completed");

describe.each(["github", "azure-devops"] as const)("drive on %s", (host) => {
  const f = fakes[host];
  const go = (script: Parameters<typeof fakeRunner>[0], waitMinutes = 1) => {
    const run = fakeRunner(script);
    const result = drive(adapter(host, run), prOf(host), { landing: AUTO, waitMinutes, intervalSeconds: 0 }, noSleep);
    return { run, result };
  };

  test("auto allowed: requiredPending sets auto once, then merged", () => {
    const { run, result } = go([...f.state({ requiredPending: true, checks: ["pending"] }), f.enableAuto(), ...f.state({ requiredPending: true, autoSet: true, checks: ["pending"] }), ...f.state({ merged: true })]);
    expect(result.status).toBe("merged");
    expect(run.calls.filter(isAutoOn)).toHaveLength(1);
    expect(run.calls.some(isMerge)).toBe(false);
  });

  test("watch: nothing required pending waits for every check, then merges with the head pinned", () => {
    const { run, result } = go([...f.state({ checks: ["pending", "passed"] }), ...f.state({ checks: ["passed", "passed"] }), ...f.merge("ok"), ...f.state({ merged: true })]);
    expect(result.status).toBe("merged");
    expect(run.calls.some(isAutoOn)).toBe(false);
    expect(run.calls.filter(isMerge)).toHaveLength(1);
  });

  test("an optional check still pending blocks the merge until the wait runs out", () => {
    const { run, result } = go([...f.state({ checks: ["passed", "pending"] })], 0);
    expect(result.status).toBe("pending");
    expect(run.calls.some(isMerge)).toBe(false);
  });

  test("awaiting-review: no merge call", () => {
    const { run, result } = go([...f.state({ review: true, checks: ["passed"] })]);
    expect(result.status).toBe("awaiting-review");
    expect(run.calls.some(isMerge)).toBe(false);
  });

  test("an optional check fails after auto was set: auto is cancelled, checks-failed", () => {
    const { run, result } = go([...f.state({ autoSet: true, checks: ["failed", "passed"] }), f.disableAuto()]);
    expect(result.status).toBe("checks-failed");
    expect(result.failures?.map((c) => c.name)).toEqual(["check0"]);
    expect(run.calls.some(isAutoOff)).toBe(true);
  });

  test("conflict: no merge call", () => {
    const { run, result } = go([...f.state({ conflict: true, checks: ["passed"] })]);
    expect(result.status).toBe("conflict");
    expect(run.calls.some(isMerge)).toBe(false);
  });

  test("head moved on merge: polls again, then merges", () => {
    const { run, result } = go([...f.state({ checks: ["passed"] }), ...f.merge("moved"), ...f.state({ checks: ["passed"] }), ...f.merge("ok"), ...f.state({ merged: true })]);
    expect(result.status).toBe("merged");
    expect(run.calls.filter((c) => c.includes("--match-head-commit") || c.includes("completed")).length).toBeGreaterThanOrEqual(1);
  });

  test("no checks reported yet (CI not started): waits instead of merging", () => {
    const { run, result } = go([...f.state({})], 0);
    expect(result.status).toBe("pending");
    expect(run.calls.some(isMerge)).toBe(false);
  });

  test("still no checks after the settle time (a repo with no CI): merges", () => {
    const run = fakeRunner([...f.state({}), ...f.merge("ok"), ...f.state({ merged: true })]);
    const result = drive(adapter(host, run), prOf(host), { landing: AUTO, waitMinutes: 1, intervalSeconds: 0, settleSeconds: 0 }, noSleep);
    expect(result.status).toBe("merged");
  });

  test("auto-merge refused by the host: notes it, watches, and merges when the checks pass", () => {
    const refused = { ...f.enableAuto(), status: 1, out: "", err: "Auto merge is not allowed for this repository" };
    const { run, result } = go([...f.state({ requiredPending: true, checks: ["pending"] }), refused, ...f.state({ checks: ["passed"] }), ...f.merge("ok"), ...f.state({ merged: true })]);
    expect(result.status).toBe("merged");
    expect(result.notes?.join("\n")).toContain("not allowed");
    expect(run.calls.filter(isAutoOn)).toHaveLength(1);
  });

  test("auto-merge refused and the wait runs out: pending, not auto-set", () => {
    const refused = { ...f.enableAuto(), status: 1, out: "", err: "Auto merge is not allowed for this repository" };
    const { result } = go([...f.state({ requiredPending: true, checks: ["pending"] }), refused], 0);
    expect(result.status).toBe("pending");
  });

  test("head moved and the wait runs out: pending, with no unbounded re-poll", () => {
    const { result } = go([...f.state({ checks: ["passed"] }), ...f.merge("moved")], 0);
    expect(result.status).toBe("pending");
  });

  test("head moved: sleeps before polling again", () => {
    let sleeps = 0;
    const run = fakeRunner([...f.state({ checks: ["passed"] }), ...f.merge("moved"), ...f.state({ checks: ["passed"] }), ...f.merge("ok"), ...f.state({ merged: true })]);
    const result = drive(adapter(host, run), prOf(host), { landing: AUTO, waitMinutes: 1, intervalSeconds: 0 }, () => sleeps++);
    expect(result.status).toBe("merged");
    expect(sleeps).toBe(1);
  });

  test("wait runs out: auto-set when auto was requested", () => {
    const { result } = go([...f.state({ requiredPending: true, checks: ["pending"] }), f.enableAuto()], 0);
    expect(result.status).toBe("auto-set");
  });

  test("status mode (noMerge) reads once and never sets auto or merges", () => {
    const run = fakeRunner([...f.state({ requiredPending: true, checks: ["passed"] })]);
    const result = drive(adapter(host, run), prOf(host), { landing: AUTO, noMerge: true, intervalSeconds: 0 }, noSleep);
    expect(result.status).toBe("pending");
    expect(run.calls.some((c) => isAutoOn(c) || isMerge(c))).toBe(false);
  });

  test("a CLI failure mid-poll is an error with the CLI's first line, not a throw", () => {
    const run = fakeRunner([]);
    const result = drive(adapter(host, run), prOf(host), { landing: AUTO, intervalSeconds: 0 }, noSleep);
    expect(result.status).toBe("error");
    expect(result.reason).toContain("unexpected call");
  });
});

test("checks-failed carries the failing GitHub check's log", () => {
  const run = fakeRunner([...github.state({ checks: ["passed", "failed"] }), { match: starts("gh", "run", "view", "41"), out: "boom\nError: expected 1" }]);
  const result = drive(githubAdapter(run, "."), prOf("github"), { landing: AUTO, intervalSeconds: 0 }, noSleep);
  expect(result.status).toBe("checks-failed");
  expect(result.failures).toEqual([expect.objectContaining({ name: "check1", log: "boom\nError: expected 1" })]);
});

describe("parseCli", () => {
  test("reads land and status with their flags", () => {
    expect(parseCli(["land", "--wait", "30", "--interval", "5", "--json"])).toEqual({
      options: { root: ".", pmRoot: "planning/", waitMinutes: 30, intervalSeconds: 5, noMerge: false },
      json: true,
    });
    expect(parseCli(["status", "--root", "x", "--pm-root", "pm/"])).toEqual({ options: { root: "x", pmRoot: "pm/", waitMinutes: undefined, intervalSeconds: undefined, noMerge: true }, json: false });
  });

  test("refuses a wait or interval that is not a number, so polling is never unbounded", () => {
    expect(parseCli(["land", "--wait", "30m"])).toEqual({ error: expect.stringContaining('--wait "30m"') });
    expect(parseCli(["land", "--interval", "-1"])).toEqual({ error: expect.stringContaining('--interval "-1"') });
    expect(parseCli(["land", "--wait"])).toEqual({ error: expect.stringContaining("--wait") });
    expect(parseCli(["ship"])).toEqual({ error: expect.stringContaining("usage") });
  });
});
