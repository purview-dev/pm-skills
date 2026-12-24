import { expect, test } from "bun:test";
import { drive } from "./host.ts";
import { fakeRunner } from "./fake-runner.ts";
import { github } from "./host-fakes.ts";
import { githubAdapter } from "./github.ts";
import { parseLanding } from "./landing.ts";

const opts={landing:{...parseLanding(""),merge:"auto" as const},waitMinutes:0,intervalSeconds:0};
const pr={number:7,url:github.url};
test("strict landing blocks remote heads other than verified local HEAD",()=>{
  const run=fakeRunner(github.state({checks:["passed"]}));
  const result=drive(githubAdapter(run,"."),pr,{...opts,expectedHead:"different"},()=>{});
  expect(result.status).toBe("blocked");
  expect(result.blocker).toBe("stale-receipt");
  expect(run.calls.some(c=>c.includes("--match-head-commit")||c.includes("--auto"))).toBe(false);
});
test("strict pending check does not enable autonomous host merge",()=>{
  const run=fakeRunner(github.state({requiredPending:true,checks:["pending"]}));
  const result=drive(githubAdapter(run,"."),pr,{...opts,expectedHead:"H"},()=>{});
  expect(result.status).toBe("pending");
  expect(run.calls.some(c=>c.includes("--auto"))).toBe(false);
});
test("strict landing pins merge and disables previously enabled auto-merge",()=>{
  const run=fakeRunner([...github.state({autoSet:true,checks:["passed"]}),github.disableAuto(),...github.merge("ok"),...github.state({merged:true})]);
  const result=drive(githubAdapter(run,"."),pr,{...opts,expectedHead:"H",waitMinutes:1},()=>{});
  expect(result.status).toBe("merged");
  expect(run.calls.some(c=>c.includes("--disable-auto"))).toBe(true);
  expect(run.calls.some(c=>c.includes("--match-head-commit") && c.includes("H"))).toBe(true);
});
