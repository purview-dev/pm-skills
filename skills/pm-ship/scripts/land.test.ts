// land against real git: push, PR title and body, cleanup after the merge, a
// linked worktree, and the guards. Host CLIs are scripted (host-fakes.ts).
// Slow on hosts where git is slow (each case runs about ten git commands), so
// it runs in CI and `just lint-check`, not `just test` (like pm-next's sync
// test). Each case copies a template repository built once.

import { afterAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fakeRunner } from "./fake-runner.ts";
import { azure, BRANCH, github } from "./host-fakes.ts";
import { land } from "./host.ts";
import type { HostName } from "./landing.ts";

const DONE = `- 2026-12-18 R-001 Add x. Milestone: none. Owner: agent. Result: branch ${BRANCH}.`;
const NOW_ACTIVE = "# Now\n\n- Status: active\n- Item: R-001 Add x\n- Spec: docs/spec.md\n- Plan: docs/plan.md\n\n## Done when\n\n- x exists\n- tests pass\n\n## Checkpoint\n";
const NOW_IDLE = "# Now\n\n- Status: idle\n- Item:\n\n## Done when\n\n## Checkpoint\n";
const root = realpathSync(mkdtempSync(join(tmpdir(), "pm-ship-land-")));
afterAll(() => rmSync(root, { recursive: true, force: true, maxRetries: 5 }));

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")}: ${r.stderr}`);
  return r.stdout.trim();
}

const config = (host: HostName | "auto", merge: string) =>
  `# PM configuration\n\n## Install\n\n- Rules version: 25\n\n## Commits\n\n- PM branch: main\n\n## Landing\n\n- Host: ${host}\n- Merge: ${merge}\n- Check timeout: 1 minutes\n`;

interface Repo {
  work: string;
  bare: string;
}

const templates = new Map<string, Repo>();

/** Build a template once per variant: main pushed, the item branch claimed, coded, and closed. */
function template(codeSubject: string, withDone: boolean): Repo {
  const key = `${codeSubject}|${withDone}`;
  const hit = templates.get(key);
  if (hit) return hit;
  const dir = join(root, `t${templates.size}`);
  mkdirSync(dir);
  const bare = join(dir, "origin.git");
  const work = join(dir, "work");
  git(dir, "init", "-q", "--bare", "-b", "main", bare);
  git(dir, "init", "-q", "-b", "main", work);
  for (const [k, v] of [["user.email", "t@example.com"], ["user.name", "T"], ["core.autocrlf", "false"], ["commit.gpgsign", "false"]]) git(work, "config", k, v);
  git(work, "remote", "add", "origin", bare);
  mkdirSync(join(work, "planning"));
  writeFileSync(join(work, "planning", "config.md"), config("github", "manual"));
  writeFileSync(join(work, "planning", "LOG.md"), "# Log\n\n## Done\n\n## Dropped\n");
  writeFileSync(join(work, "planning", "NOW.md"), NOW_IDLE);
  git(work, "add", "-A");
  git(work, "commit", "-q", "-m", "docs(pm): init");
  git(work, "push", "-q", "-u", "origin", "main");
  git(work, "switch", "-q", "-c", BRANCH);
  writeFileSync(join(work, "planning", "NOW.md"), NOW_ACTIVE);
  writeFileSync(join(work, "x.txt"), "x\n");
  git(work, "add", "-A");
  git(work, "commit", "-q", "-m", "docs(pm): claim R-001 add-x");
  writeFileSync(join(work, "x.txt"), "x2\n");
  git(work, "commit", "-q", "-am", codeSubject);
  if (withDone) {
    writeFileSync(join(work, "planning", "NOW.md"), NOW_IDLE);
    writeFileSync(join(work, "planning", "LOG.md"), `# Log\n\n## Done\n\n${DONE}\n\n## Dropped\n`);
    git(work, "commit", "-q", "-am", "docs(pm): close R-001 add-x");
  }
  const repo = { work, bare };
  templates.set(key, repo);
  return repo;
}

let copies = 0;

/** A fresh copy of a template on the item branch, with Landing set and committed so the worktree stays clean. */
function repo(host: HostName | "auto", merge: "manual" | "auto", opts: { codeSubject?: string; noDone?: boolean } = {}): Repo {
  const t = template(opts.codeSubject ?? "feat(x): add x", !opts.noDone);
  const dir = join(root, `c${copies++}`);
  cpSync(join(t.work, ".."), dir, { recursive: true });
  const r = { work: join(dir, "work"), bare: join(dir, "origin.git") };
  git(r.work, "remote", "set-url", "origin", r.bare);
  writeFileSync(join(r.work, "planning", "config.md"), config(host, merge));
  if (git(r.work, "status", "--porcelain") !== "") git(r.work, "commit", "-q", "-am", "docs(pm): landing");
  return r;
}

/** Stands in for the host's merge: the item branch lands on origin main. */
const hostMerge = (r: Repo) => () => git(r.work, "push", "-q", "origin", `${BRANCH}:main`);
const noSleep = () => {};
const opts = (dir: string) => ({ root: dir, pmRoot: "planning/", waitMinutes: 1, intervalSeconds: 0 });
const titleOf = (calls: string[][]) => {
  const create = calls.find((c) => c.includes("create"))!;
  return create[create.indexOf("--title") + 1];
};

function expectSynced(r: Repo) {
  expect(git(r.work, "branch", "--show-current")).toBe("main");
  expect(git(r.work, "rev-parse", "main")).toBe(git(r.work, "rev-parse", "origin/main"));
  expect(git(r.work, "branch", "--list", BRANCH)).toBe("");
  expect(git(r.work, "ls-remote", "--heads", "origin", BRANCH)).toBe("");
}

describe("land", () => {
  test("manual on GitHub: pushes, opens the PR titled from the code commit type and the item title, returns opened", () => {
    const r = repo("github", "manual");
    const run = fakeRunner([...github.cli(), github.list("none"), github.create()]);
    const result = land(opts(r.work), run, undefined, noSleep);
    expect(result).toMatchObject({ status: "opened", url: github.url });
    expect(git(r.work, "ls-remote", "--heads", "origin", BRANCH)).not.toBe("");
    expect(titleOf(run.calls)).toBe("feat(x): add x (R-001)");
  });

  test("PR-only on GitHub overrides auto merge and leaves the branch in place", () => {
    const r = repo("github", "auto");
    const main = git(r.work, "rev-parse", "origin/main");
    const run = fakeRunner([...github.cli(), github.list("none"), github.create()]);
    const result = land({ ...opts(r.work), openOnly: true }, run, undefined, noSleep);
    expect(result).toMatchObject({ status: "opened", url: github.url });
    expect(git(r.work, "branch", "--show-current")).toBe(BRANCH);
    expect(git(r.work, "rev-parse", "origin/main")).toBe(main);
    expect(git(r.work, "ls-remote", "--heads", "origin", BRANCH)).not.toBe("");
    expect(run.calls.some((c) => c.includes("--auto") || c.includes("merge"))).toBe(false);
  });

  test("PR-only on Azure DevOps overrides auto merge", () => {
    const r = repo("azure-devops", "auto");
    const run = fakeRunner([...azure.cli(), azure.list("none"), azure.create()]);
    expect(land({ ...opts(r.work), openOnly: true }, run, undefined, noSleep).status).toBe("opened");
    expect(git(r.work, "branch", "--show-current")).toBe(BRANCH);
    expect(run.calls.some((c) => c.includes("--auto-complete") || c.includes("completed"))).toBe(false);
  });

  test("PR-only on an already merged PR does not switch or delete the branch", () => {
    const r = repo("github", "auto");
    git(r.work, "push", "-q", "-u", "origin", BRANCH);
    hostMerge(r)();
    const run = fakeRunner([...github.cli(), github.list("merged")]);
    expect(land({ ...opts(r.work), openOnly: true }, run, undefined, noSleep).status).toBe("merged");
    expect(git(r.work, "branch", "--show-current")).toBe(BRANCH);
    expect(git(r.work, "ls-remote", "--heads", "origin", BRANCH)).not.toBe("");
  });

  test("manual on Azure DevOps: the description holds the Done line, Done when, and the spec", () => {
    const r = repo("azure-devops", "manual");
    let body = "";
    const create = { ...azure.create(), then: (args: string[]) => (body = readFileSync(args[args.indexOf("--description") + 1]!.slice(1), "utf8")) };
    const run = fakeRunner([...azure.cli(), azure.list("none"), create]);
    expect(land(opts(r.work), run, undefined, noSleep).status).toBe("opened");
    expect(body).toContain(DONE);
    expect(body).toContain("- x exists");
    expect(body).toContain("- Spec: docs/spec.md");
  });

  test("merged: switches to main, syncs it, deletes the local and remote branch", () => {
    const r = repo("github", "auto");
    const run = fakeRunner([...github.cli(), github.list("none"), github.create(), ...github.state({ merged: true, then: hostMerge(r) })]);
    expect(land(opts(r.work), run, undefined, noSleep).status).toBe("merged");
    expectSynced(r);
  });

  test("rerun after opened: finds the open PR and creates no second one", () => {
    const r = repo("github", "manual");
    git(r.work, "push", "-q", "-u", "origin", BRANCH);
    const run = fakeRunner([...github.cli(), github.list("open")]);
    expect(land(opts(r.work), run, undefined, noSleep).status).toBe("opened");
    expect(run.calls.some((c) => c.includes("create"))).toBe(false);
  });

  test("rerun after merged: finds the merged PR and only cleans up", () => {
    const r = repo("azure-devops", "manual");
    git(r.work, "push", "-q", "-u", "origin", BRANCH);
    hostMerge(r)();
    const run = fakeRunner([...azure.cli(), azure.list("merged")]);
    expect(land(opts(r.work), run, undefined, noSleep).status).toBe("merged");
    expectSynced(r);
  });

  test("linked worktree: syncs the main worktree, keeps the branch, names the cleanup", () => {
    const r = repo("github", "auto");
    git(r.work, "switch", "-q", "main");
    const wt = join(r.work, "..", "wt");
    git(r.work, "worktree", "add", "-q", wt, BRANCH);
    const run = fakeRunner([...github.cli(), github.list("none"), github.create(), ...github.state({ merged: true, then: hostMerge(r) })]);
    const result = land(opts(wt), run, undefined, noSleep);
    expect(result.status).toBe("merged");
    expect(git(r.work, "rev-parse", "main")).toBe(git(r.work, "rev-parse", "origin/main"));
    expect(git(r.work, "branch", "--list", BRANCH)).not.toBe("");
    expect(result.notes.join("\n")).toContain("git worktree remove");
  });

  test("only docs commits: the title falls back to feat: <title> (<ID>)", () => {
    const r = repo("github", "manual", { codeSubject: "docs(spec): x design (R-001)" });
    const run = fakeRunner([...github.cli(), github.list("none"), github.create()]);
    land(opts(r.work), run, undefined, noSleep);
    expect(titleOf(run.calls)).toBe("feat: add x (R-001)");
  });

  test("PM branch checked out in a linked worktree: syncs it there, keeps the item branch, names the cleanup", () => {
    const r = repo("github", "auto");
    const pmTree = join(r.work, "..", "pm");
    git(r.work, "worktree", "add", "-q", pmTree, "main");
    const run = fakeRunner([...github.cli(), github.list("none"), github.create(), ...github.state({ merged: true, then: hostMerge(r) })]);
    const result = land(opts(r.work), run, undefined, noSleep);
    expect(result).toMatchObject({ status: "merged" });
    expect(git(pmTree, "rev-parse", "HEAD")).toBe(git(r.work, "rev-parse", "origin/main"));
    expect(git(r.work, "branch", "--show-current")).toBe(BRANCH);
    expect(result.notes.join("\n")).toContain("main is checked out in");
  });
});

describe("land guards: error, nothing pushed", () => {
  const unpushed = (r: Repo) => expect(git(r.work, "ls-remote", "--heads", "origin", BRANCH)).toBe("");

  test("on the PM branch", () => {
    const r = repo("github", "auto");
    git(r.work, "switch", "-q", "main");
    const result = land(opts(r.work), fakeRunner(github.cli()), undefined, noSleep);
    expect(result.status).toBe("error");
    expect(result.reason).toContain("PM branch");
  });

  test("no Done line for the branch", () => {
    const r = repo("github", "auto", { noDone: true });
    const result = land(opts(r.work), fakeRunner(github.cli()), undefined, noSleep);
    expect(result.status).toBe("error");
    expect(result.reason).toContain("pm-checkpoint");
    unpushed(r);
  });

  test("a dirty worktree", () => {
    const r = repo("github", "auto");
    appendFileSync(join(r.work, "x.txt"), "more\n");
    expect(land(opts(r.work), fakeRunner(github.cli()), undefined, noSleep)).toMatchObject({ status: "error", blocker: "dirty-worktree" });
    unpushed(r);
  });

  test("gh missing", () => {
    const r = repo("github", "auto");
    expect(land(opts(r.work), fakeRunner([]), undefined, noSleep)).toMatchObject({ status: "error", reason: "gh is not installed" });
    unpushed(r);
  });

  test("a local remote with Host: auto names the Host setting", () => {
    const r = repo("auto", "auto");
    const result = land(opts(r.work), fakeRunner([]), undefined, noSleep);
    expect(result.status).toBe("error");
    expect(result.reason).toContain("Host");
    unpushed(r);
  });
});

for (const openOnly of [false, true]) test(`rules 26 ${openOnly ? "PR-only publishing" : "landing"} without committed assurance receipt cannot push`,()=>{
  const r=repo("github","manual");
  const path=join(r.work,"planning","config.md");
  writeFileSync(path,readFileSync(path,"utf8").replace("- Rules version: 25","- Rules version: 26"));
  git(r.work,"commit","-qam","docs(pm): upgrade rules");
  const run=fakeRunner([...github.cli(),github.list("none")]);
  const result=land({...opts(r.work),openOnly},run,undefined,noSleep);
  expect(result.status).toBe("error");
  expect(result.reason).toContain("committed receipt missing");
  expect(result.blocker).toBe("missing-receipt");
  expect(git(r.work,"ls-remote","--heads","origin",BRANCH)).toBe("");
});

for (const value of ["", "- Rules version: 25\n- Rules version: 36"]) test("unknown rules version cannot publish",()=>{
  const r=repo("github","manual");
  const path=join(r.work,"planning","config.md");
  writeFileSync(path,readFileSync(path,"utf8").replace("- Rules version: 25",value));
  git(r.work,"commit","-qam","docs(pm): alter rules version");
  const result=land(opts(r.work),fakeRunner([]),undefined,noSleep);
  expect(result.status).toBe("error");
  expect(result.reason).toContain("Rules version");
  expect(git(r.work,"ls-remote","--heads","origin",BRANCH)).toBe("");
});

test("current rules allow publishing a revision-bound verified receipt",()=>{
  const r=repo("github","manual");
  const configPath=join(r.work,"planning","config.md");
  writeFileSync(configPath,readFileSync(configPath,"utf8").replace("- Rules version: 25","- Rules version: 36"));
  writeFileSync(join(r.work,"planning","NOW.md"),NOW_ACTIVE);
  git(r.work,"commit","-qam","docs(pm): verified checkpoint");
  const revision=git(r.work,"rev-parse","HEAD");
  const receipt={item:"R-001",revision,profile:"standard",checks:["x exists","tests pass"].map(name=>({
    name,command:"fixture check",outcome:"passed",required:true,evidence:"fixture passed"
  })),review:{mode:"self",findings:[]},requirements:[],acceptance:"not-required"};
  mkdirSync(join(r.work,"planning","assurance"),{recursive:true});
  writeFileSync(join(r.work,"planning","assurance","R-001.md"),"# Verification receipt\n\n```json\n"+JSON.stringify(receipt)+"\n```\n");
  writeFileSync(join(r.work,"planning","NOW.md"),NOW_IDLE);
  git(r.work,"add","planning");git(r.work,"commit","-qm","docs(pm): receipt");
  const head=git(r.work,"rev-parse","HEAD");
  const state=github.state({})[0]!;
  const output=JSON.parse(typeof state.out==="string" ? state.out : "{}");output.headRefOid=head;state.out=JSON.stringify(output);
  const result=land(opts(r.work),fakeRunner([...github.cli(),github.list("none"),github.create(),state]),undefined,noSleep);
  expect(result.status).toBe("opened");
  expect(git(r.work,"ls-remote","--heads","origin",BRANCH)).toContain(head);
});
