// Test helper: scripted gh and az answers for one pull request (number 7 on
// GitHub, 9 on Azure DevOps) whose head is "H", shared by host.test.ts and
// land.test.ts.

import { type FakeEntry, starts } from "./fake-runner.ts";
import type { HostName } from "./landing.ts";

export const BRANCH = "feat/r-001-x";

export type CheckState = "pending" | "passed" | "failed";
export interface S {
  merged?: boolean;
  requiredPending?: boolean;
  review?: boolean;
  checks?: CheckState[];
  conflict?: boolean;
  autoSet?: boolean;
  then?: () => void;
}

export interface HostFake {
  cli(): FakeEntry[];
  list(kind: "none" | "open" | "merged"): FakeEntry;
  create(): FakeEntry;
  state(s: S): FakeEntry[];
  enableAuto(): FakeEntry;
  disableAuto(): FakeEntry;
  merge(result: "ok" | "moved", then?: () => void): FakeEntry[];
  url: string;
}

export const github: HostFake = {
  url: "https://github.com/o/r/pull/7",
  cli: () => [{ match: starts("gh", "--version") }, { match: starts("gh", "auth", "status") }],
  list: (kind) => ({
    match: starts("gh", "pr", "list"),
    out: kind === "none" ? "[]" : JSON.stringify([{ number: 7, url: github.url, state: kind === "open" ? "OPEN" : "MERGED" }]),
  }),
  create: () => ({ match: starts("gh", "pr", "create"), out: `${github.url}\n` }),
  state: (s) => [
    {
      match: starts("gh", "pr", "view"),
      then: s.then,
      out: JSON.stringify({
        state: s.merged ? "MERGED" : "OPEN",
        url: github.url,
        isDraft: false,
        mergeable: s.conflict ? "CONFLICTING" : "MERGEABLE",
        mergeStateStatus: s.requiredPending ? "BLOCKED" : "CLEAN",
        reviewDecision: s.review ? "REVIEW_REQUIRED" : "",
        headRefOid: "H",
        autoMergeRequest: s.autoSet ? { enabledAt: "t" } : null,
        statusCheckRollup: (s.checks ?? []).map((c, i) => ({
          __typename: "CheckRun",
          name: `check${i}`,
          status: c === "pending" ? "IN_PROGRESS" : "COMPLETED",
          conclusion: c === "failed" ? "FAILURE" : c === "passed" ? "SUCCESS" : "",
          detailsUrl: `https://github.com/o/r/actions/runs/4${i}/job/1`,
        })),
      }),
    },
  ],
  enableAuto: () => ({ match: (c, a) => c === "gh" && a[1] === "merge" && a.includes("--auto") }),
  disableAuto: () => ({ match: (c, a) => c === "gh" && a.includes("--disable-auto") }),
  merge: (result, then) => [
    result === "ok"
      ? { match: (c, a) => c === "gh" && a[1] === "merge" && a.includes("--match-head-commit"), then }
      : { match: (c, a) => c === "gh" && a[1] === "merge" && a.includes("--match-head-commit"), status: 1, err: "Head branch was modified." },
  ],
};

export const azure: HostFake = {
  url: "https://w/pullrequest/9",
  cli: () => [{ match: starts("az", "--version") }, { match: starts("az", "extension", "show") }, { match: starts("az", "account", "show") }],
  list: (kind) => ({
    match: starts("az", "repos", "pr", "list"),
    out: kind === "none" ? "[]" : JSON.stringify([{ pullRequestId: 9, status: kind === "open" ? "active" : "completed", repository: { webUrl: "https://w" } }]),
  }),
  create: () => ({ match: starts("az", "repos", "pr", "create"), out: JSON.stringify({ pullRequestId: 9, repository: { webUrl: "https://w" } }) }),
  state: (s) => [
    {
      match: starts("az", "repos", "pr", "show"),
      then: s.then,
      out: JSON.stringify({
        pullRequestId: 9,
        status: s.merged ? "completed" : "active",
        mergeStatus: s.conflict ? "conflicts" : "succeeded",
        sourceRefName: `refs/heads/${BRANCH}`,
        lastMergeSourceCommit: { commitId: "H" },
        autoCompleteSetBy: s.autoSet ? { id: "u" } : null,
        repository: { webUrl: "https://w" },
      }),
    },
    {
      match: starts("az", "repos", "pr", "policy", "list"),
      out: JSON.stringify([
        ...(s.review ? [{ status: "queued", configuration: { isBlocking: true, type: { displayName: "Minimum number of reviewers" } } }] : []),
        ...(s.requiredPending ? [{ status: "running", configuration: { isBlocking: true, type: { displayName: "Build" } }, context: { buildId: 900 } }] : []),
      ]),
    },
    {
      match: (c, a) => c === "az" && a[0] === "pipelines" && a.includes("refs/pull/9/merge"),
      out: JSON.stringify(
        (s.checks ?? []).map((c, i) => ({ id: 800 + i, definition: { name: `check${i}` }, status: c === "pending" ? "inProgress" : "completed", result: c === "failed" ? "failed" : "succeeded", sourceVersion: "H" })),
      ),
    },
    { match: (c, a) => c === "az" && a[0] === "pipelines" && a.includes(`refs/heads/${BRANCH}`), out: "[]" },
  ],
  enableAuto: () => ({ match: (c, a) => c === "az" && a[2] === "update" && a.includes("--auto-complete") && a.includes("true") && !a.includes("--status"), out: "{}" }),
  disableAuto: () => ({ match: (c, a) => c === "az" && a[2] === "update" && a.includes("--auto-complete") && a.includes("false"), out: "{}" }),
  merge: (result, then) =>
    result === "ok"
      ? [
          { match: starts("az", "repos", "pr", "show"), out: JSON.stringify({ pullRequestId: 9, status: "active", lastMergeSourceCommit: { commitId: "H" } }) },
          { match: (c, a) => c === "az" && a[2] === "update" && a.includes("completed"), out: "{}", then },
        ]
      : [{ match: starts("az", "repos", "pr", "show"), out: JSON.stringify({ pullRequestId: 9, status: "active", lastMergeSourceCommit: { commitId: "H2" } }) }],
};

export const fakes: Record<HostName, HostFake> = { github, "azure-devops": azure };
