import { describe, expect, test } from "bun:test";
import { detectHost, gate, remoteHost, parseLanding, parsePmBranch, type PrState } from "./landing.ts";

function pr(overrides: Partial<PrState> = {}): PrState {
  return {
    number: 1,
    url: "https://example.test/pr/1",
    state: "open",
    draft: false,
    headSha: "abc",
    conflict: false,
    reviewRequired: false,
    requiredPending: false,
    autoSet: false,
    checks: [],
    ...overrides,
  };
}

describe("parseLanding", () => {
  test("defaults when the section is missing", () => {
    expect(parseLanding("# PM configuration\n")).toEqual({
      host: "auto",
      merge: "manual",
      mergeMethod: "squash",
      fixAttempts: 2,
      checkTimeoutMinutes: 30,
    });
  });

  test("reads every key", () => {
    const text = "## Landing\n\n- Host: azure-devops\n- Merge: auto\n- Merge method: rebase\n- Fix attempts: 0\n- Check timeout: 5 minutes\n\n## Last review\n";
    expect(parseLanding(text)).toEqual({
      host: "azure-devops",
      merge: "auto",
      mergeMethod: "rebase",
      fixAttempts: 0,
      checkTimeoutMinutes: 5,
    });
  });

  test("a missing key takes its default", () => {
    expect(parseLanding("## Landing\n\n- Merge: auto\n").mergeMethod).toBe("squash");
  });

  test("rejects an invalid value, naming the key", () => {
    expect(() => parseLanding("## Landing\n\n- Merge: sometimes\n")).toThrow(/Merge/);
    expect(() => parseLanding("## Landing\n\n- Fix attempts: two\n")).toThrow(/Fix attempts/);
    expect(() => parseLanding("## Landing\n\n- Check timeout: soon\n")).toThrow(/Check timeout/);
  });

  test("reads CRLF files", () => {
    expect(parseLanding("## Landing\r\n\r\n- Merge: auto\r\n").merge).toBe("auto");
  });
});

describe("parsePmBranch", () => {
  test("reads PM branch from Commits, default main", () => {
    expect(parsePmBranch("## Commits\n\n- PM branch: trunk\n")).toBe("trunk");
    expect(parsePmBranch("# PM configuration\n")).toBe("main");
  });
});

describe("detectHost", () => {
  test.each([
    ["git@github.com:o/r.git", "github"],
    ["https://github.com/o/r", "github"],
    ["git@ssh.dev.azure.com:v3/org/proj/repo", "azure-devops"],
    ["https://org@dev.azure.com/org/proj/_git/repo", "azure-devops"],
    ["https://org.visualstudio.com/proj/_git/repo", "azure-devops"],
    ["/tmp/remote.git", null],
    ["https://gitlab.com/o/r.git", null],
  ] as const)("%s", (url, host) => expect(detectHost(url)).toBe(host));
});

describe("remoteHost", () => {
  test.each([
    ["git@github.com:o/r.git", "github.com"],
    ["https://user@GHE.example.com/o/r", "ghe.example.com"],
    ["ssh://git@ssh.dev.azure.com/v3/org/proj/repo", "ssh.dev.azure.com"],
    ["/tmp/remote.git", null],
  ] as const)("%s", (url, host) => expect(remoteHost(url)).toBe(host));
});

describe("gate", () => {
  test("a failed optional check blocks the merge", () => {
    expect(gate(pr({ checks: [{ name: "lint", state: "failed" }] }))).toBe("checks-failed");
  });

  test("a pending optional check blocks the merge", () => {
    expect(gate(pr({ checks: [{ name: "docs", state: "pending" }] }))).toBe("pending");
  });

  test("order: merged, closed, draft, conflict, failed, review, pending, merge", () => {
    expect(gate(pr({ state: "merged", draft: true }))).toBe("merged");
    expect(gate(pr({ state: "closed" }))).toBe("blocked");
    expect(gate(pr({ draft: true, conflict: true }))).toBe("blocked");
    expect(gate(pr({ conflict: true, reviewRequired: true }))).toBe("conflict");
    expect(gate(pr({ reviewRequired: true, checks: [{ name: "ci", state: "failed" }] }))).toBe("checks-failed");
    expect(gate(pr({ reviewRequired: true, requiredPending: true }))).toBe("awaiting-review");
    expect(gate(pr({ requiredPending: true }))).toBe("pending");
    expect(gate(pr({ checks: [{ name: "ci", state: "passed" }] }))).toBe("merge");
  });

  test("unknown mergeability waits, and a blocking policy that is not a check blocks", () => {
    expect(gate(pr({ mergeUnknown: true, checks: [{ name: "ci", state: "passed" }] }))).toBe("pending");
    expect(gate(pr({ blockedBy: "Work item linking", checks: [{ name: "ci", state: "passed" }] }))).toBe("blocked");
    expect(gate(pr({ blockedBy: "Work item linking", conflict: true }))).toBe("blocked");
  });
});
