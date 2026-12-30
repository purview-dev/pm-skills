import { expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { required, verifyEvidence, inputDigest, parseHosts } from "../evaluations/release-gate.ts";
import { cases } from "../evaluations/run.ts";
import { gate, parseProduct } from "../skills/pm-docs/references/pm-export/scripts/product.ts";

test("optional evidence requires complete passing results for each recorded host and exact inputs",()=>{
  const results=Object.entries(required).flatMap(([id,count])=>Array.from({length:count},(_,i)=>({case:id,phase:i+1,passed:true})));
  const evidence={digest:"current",hosts:[{host:"host-a",results},{host:"host-b",results}]};
  expect(verifyEvidence(evidence,"current")).toBe(true);
  expect(verifyEvidence(evidence,"changed")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:evidence.hosts.slice(0,1)},"current")).toBe(true);
  expect(verifyEvidence({...evidence,hosts:[]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],evidence.hosts[0]]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],{host:" HOST-A ",results}]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],{host:"host-b",results:results.slice(1)}]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],{host:"host-b",results:[...results.slice(1),results[1]]}]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],{host:"host-b",results:[null,...results.slice(1)]}]} as unknown as typeof evidence,"current")).toBe(false);
  expect(inputDigest()).toMatch(/^[0-9a-f]{64}$/);
});

test("optional evaluation accepts one or more distinct host and adapter pairs", () => {
  const a=join(import.meta.dir,"../evaluations/adapters/opencode.ts");
  const b=join(import.meta.dir,"../evaluations/adapters/codex.ts");
  expect(parseHosts(["one",a])).toEqual([{host:"one",adapter:a}]);
  expect(parseHosts(["one",a,"two",b])).toHaveLength(2);
  expect(()=>parseHosts([])).toThrow();
  expect(()=>parseHosts(["one"])).toThrow();
  expect(()=>parseHosts(["one",a," ONE ",b])).toThrow();
  expect(()=>parseHosts(["one",a,"two",a])).toThrow();
});

test("evaluation evidence is invalidated when the evaluation checks or shipped adapters change", () => {
  const root = mkdtempSync(join(tmpdir(), "pm-evidence-inputs-"));
  const put = (path: string, value: string) => {
    const file = join(root, path);
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, value);
  };
  try {
    for (const path of [
      "skills/pm-setup/SKILL.md", "scripts/handoff-contract.ts", "scripts/skill-metadata.ts",
      "evaluations/run.ts", "evaluations/cases.json", "evaluations/release-gate.ts",
      "evaluations/checks.ts", "evaluations/adapters/lib.ts",
      "evaluations/adapters/codex.ts", "evaluations/adapters/opencode.ts",
    ]) put(path, "original\n");
    const original = inputDigest(root);
    for (const path of ["evaluations/checks.ts", "evaluations/adapters/lib.ts", "evaluations/adapters/codex.ts", "scripts/skill-metadata.ts"]) {
      put(path, "changed\n");
      expect(inputDigest(root)).not.toBe(original);
      put(path, "original\n");
    }
    put("evaluations/release-evidence.json", "result\n");
    put("evaluations/checks.test.ts", "test\n");
    put("evaluations/transcripts/host/output.json", "transcript\n");
    expect(inputDigest(root)).toBe(original);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("upgrade scenarios begin at version 23 and expect the current installed rules version", () => {
  const config = cases.find((scenario) => scenario.id === "explicit-setup-current")!.files["planning/config.md"];
  const version = /^- Rules version: (\d+)$/m.exec(config)?.[1];
  expect(version).toBeDefined();
  for (const id of ["update-pm-skills-during-item", "update-partially-applied", "update-refreshes-stale-export"]) {
    const scenario = cases.find((item) => item.id === id)!;
    expect(scenario.files["planning/config.md"]).toMatch(/^- Rules version: 23$/m);
    expect(scenario.checks).toContainEqual({ path: "planning/config.md", contains: `Rules version: ${version}` });
  }
});

test("every full-evaluation scenario exists with its expected checked phases", () => {
  for (const [id, count] of Object.entries(required)) {
    const scenario = cases.find((item) => item.id === id);
    expect(scenario).toBeDefined();
    const phases = scenario!.phases ?? [scenario!];
    expect(phases).toHaveLength(count);
    expect(phases.every((phase) => phase.checks.length > 0)).toBe(true);
  }
});

test("stale prerequisite scenario starts with valid historical evidence",()=>{
  const scenario=cases.find(item=>item.id==="stale-prerequisite-evidence")!;
  const files=new Map(Object.entries(scenario.files).filter(([path])=>path.startsWith("planning/"))
    .map(([path,text])=>[path.slice("planning/".length),text]));
  const product=parseProduct(files);
  expect(product.findings).toEqual([]);
  expect(product.receipts).toHaveLength(1);
  expect(product.coverage.find(r=>r.id==="PS-002")!.state).toBe("planned");
  expect(gate(product,"R-001")).toEqual(["PS-002/AC-001: no current passing evidence for R-001."]);
});
