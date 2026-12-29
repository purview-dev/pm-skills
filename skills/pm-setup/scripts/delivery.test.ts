import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { DOMAINS, deliveryGate, deliveryImpact, deliveryReport, inspectDelivery, loadDelivery, metricsOf, tokenErrors, type DeliveryIndex } from "./delivery.ts";
import { parseProduct, type Requirement } from "../../pm-docs/references/pm-export/scripts/product.ts";
import { validate } from "../../pm-docs/references/pm-export/scripts/schema.ts";

let root: string;
const reqs = (changed=false): Requirement[] => parseProduct(new Map([
  ["SPECIFICATION.md","# Product\n[Needs](specification/needs.md)\n"],
  ["specification/needs.md",`# Needs\n\n## PS-001 Booking\n\n- Status: agreed\n- Requirement: ${changed?"Revised booking":"Book a slot"}.\n- Source: supplied\n- Acceptance: AC-001 | e2e | Book a slot.\n\n## PS-002 Notification\n\n- Status: agreed\n- Requirement: Notify user.\n- Source: supplied\n- Dependencies: PS-001\n- Delivery items: R-001\n- Acceptance: AC-001 | integration | Notification received.\n`],
  ["ROADMAP.md","### R-001 Notify the user\n"]
])).requirements;
const put=(file:string,value:string)=>writeFileSync(join(root,file),value);
function fixture():DeliveryIndex {
  put("journey.md","# Journey\n");
  put("architecture.md","# Architecture\n");
  put("contract.json",'{"openapi":"3.1.0","info":{"title":"Fixture","version":"1"},"paths":{}}');
  return {version:1,artifacts:[
    {id:"DA-001",kind:"journey",path:"journey.md",requirements:["PS-002"],dependsOn:[]},
    {id:"DA-002",kind:"architecture",path:"architecture.md",requirements:[],dependsOn:["DA-001"]},
    {id:"DA-003",kind:"contract",path:"contract.json",requirements:["PS-002"],dependsOn:["DA-002"]}
  ],slices:[{item:"R-001",domains:["experience","architecture","contracts"],reason:"User and service boundary changes",artifacts:["DA-003"]}]};
}
function reviewed(index:DeliveryIndex,requirements=reqs()){
  const view=inspectDelivery(root,requirements,index);
  expect(view.findings).toEqual([]);
  for(const a of index.artifacts){
    const f=view.artifacts.find(v=>v.id===a.id)!.fingerprint!;
    expect(f).toMatch(/^[a-f0-9]{64}$/);
    a.review={fingerprint:f,source:"Test fixture inspected"};
  }
  return index;
}
beforeEach(()=>{root=mkdtempSync(join(tmpdir(),"pm-delivery-"));});
afterEach(()=>{rmSync(root,{recursive:true,force:true});});
describe("living delivery scope",()=>{
  test("legacy repository remains opt-in and does not write files",()=>{
    const v=inspectDelivery(root,reqs());
    expect(v.adopted).toBe(false);
    expect(deliveryGate(v,"R-001")).toEqual([]);
  });
  test("reviewed current design passes scoped readiness; unreviewed design cannot",()=>{
    const index=fixture();
    expect(deliveryGate(inspectDelivery(root,reqs(),index),"R-001").length).toBe(3);
    reviewed(index);
    const v=inspectDelivery(root,reqs(),index);
    expect(deliveryGate(v,"R-001")).toEqual([]);
    expect(v.artifacts.every(a=>a.state==="current")).toBe(true);
    expect(deliveryGate(v,"R-002").join()).toContain("no delivery scope");
  });
  test("changing a prerequisite requirement invalidates dependent artifacts transitively",()=>{
    const index=reviewed(fixture());
    const v=inspectDelivery(root,reqs(true),index);
    expect(v.artifacts.map(a=>a.state)).toEqual(["stale","stale","stale"]);
    expect(deliveryGate(v,"R-001")).toHaveLength(3);
    expect(deliveryImpact(v,reqs(true),"PS-001")).toMatchObject({requirements:["PS-001","PS-002"],items:["R-001"]});
    expect(deliveryImpact(v,reqs(true),"PS-001").artifacts.map(a=>a.id)).toEqual(["DA-001","DA-002","DA-003"]);
  });
  test("Git checkout line endings do not invalidate text reviews",()=>{
    const i=reviewed(fixture());put("architecture.md","# Architecture\r\n");
    expect(inspectDelivery(root,reqs(),i).artifacts.map(a=>a.state)).toEqual(["current","current","current"]);
  });
  test("actual artifact bytes invalidate dependent reviewed designs",()=>{
    const i=reviewed(fixture());put("architecture.md","# Revised architecture\n");
    const v=inspectDelivery(root,reqs(),i);
    expect(v.artifacts.map(a=>a.state)).toEqual(["current","stale","stale"]);
    expect(deliveryImpact(v,reqs(),"DA-002").artifacts.map(a=>a.id)).toEqual(["DA-002","DA-003"]);
  });
  test("declared domains need their artifacts, not just any document",()=>{
    const i=reviewed(fixture()); i.slices[0]!.domains.push("security","design-system");
    const v=inspectDelivery(root,reqs(),i);
    expect(deliveryGate(v,"R-001").join()).toContain("security requires a security artifact");
    expect(deliveryGate(v,"R-001").join()).toContain("design-system requires a tokens artifact");
    expect(deliveryGate(v,"R-001").join()).toContain("design-system requires a design-system artifact");
  });
  test("scoped direct work is explicit and need not create artifacts",()=>{
    const v=inspectDelivery(root,reqs(),{version:1,artifacts:[],slices:[{item:"R-001",domains:[],reason:"Small wording repair",artifacts:[]}]});
    expect(deliveryGate(v,"R-001")).toEqual([]);
  });
  test("agreed requirement links are necessary for material slices",()=>{
    const i=fixture(); i.artifacts.forEach(a=>a.requirements=[]);
    expect(inspectDelivery(root,reqs(),i).findings.map(f=>f.message)).toContain("No design/evidence artifact links PS-002.");
    i.artifacts[0]!.requirements=["PS-999"];
    expect(inspectDelivery(root,reqs(),i).artifacts[0]!.state).toBe("invalid");
  });
  test("missing dependencies and cycles fail closed",()=>{
    const i=fixture();i.artifacts[0]!.dependsOn=["DA-003"];
    expect(inspectDelivery(root,reqs(),i).findings.some(f=>f.message.includes("cycle"))).toBe(true);
    i.artifacts[0]!.dependsOn=["DA-999"];
    expect(inspectDelivery(root,reqs(),i).findings.some(f=>f.message.includes("Missing or invalid"))).toBe(true);
  });
  test("reject malformed, duplicate, unbounded and missing paths",()=>{
    const i=fixture();i.artifacts[1]!.path="../outside.md";i.artifacts[2]!.path="journey.md";
    const v=inspectDelivery(root,reqs(),i);
    expect(v.findings.some(f=>f.message.includes("repository-relative"))).toBe(true);
    expect(v.findings.some(f=>f.message.includes("Duplicate"))).toBe(true);
    expect(deliveryGate(v,"R-001").length).toBeGreaterThan(0);
    expect(inspectDelivery(root,reqs(),null).findings).toHaveLength(1);
    i.artifacts[1]!.path="missing.md";
    expect(inspectDelivery(root,reqs(),i).artifacts[1]!.state).toBe("invalid");
  });
  test("invalid JSON contract and incomplete OpenAPI block dependent reviews",()=>{
    const i=reviewed(fixture());put("contract.json","not json");
    expect(deliveryGate(inspectDelivery(root,reqs(),i),"R-001")).not.toEqual([]);
    put("contract.json",'{"openapi":"3.1.0"}');
    expect(inspectDelivery(root,reqs(),i).findings.some(f=>f.message.includes("OpenAPI"))).toBe(true);
  });
  test("malformed index is not interpreted as nonadoption",()=>{
    put("delivery.json","invalid");
    const v=inspectDelivery(root,reqs());
    expect(v.adopted).toBe(true);
    expect(deliveryGate(v,"R-001").length).toBeGreaterThan(0);
  });
  test("an unrelated stale slice need not block a current scoped item",()=>{
    const i=reviewed(fixture());put("other.md","new");
    i.artifacts.push({id:"DA-004",kind:"security",path:"other.md",requirements:[],dependsOn:[]});
    i.slices.push({item:"R-002",domains:["security"],reason:"Unrelated security",artifacts:["DA-004"]});
    const v=inspectDelivery(root,reqs(),i);
    expect(deliveryGate(v,"R-001")).toEqual([]);
    expect(deliveryGate(v,"R-002")).not.toEqual([]);
  });
});
describe("design tokens and measurements",()=>{
  test("valid tokens with inherited types, aliases and group root",()=>{
    expect(tokenErrors({color:{$type:"color",$root:{$value:"#fff"},brand:{$value:"#000"},alias:{$value:"{color.brand}"},groupAlias:{$value:"{color}"}}})).toEqual([]);
  });
  test("unknown alias, cycle, invalid mixed group/token and no tokens are rejected",()=>{
    expect(tokenErrors({a:{$value:"{b}"},b:{$value:"{a}"}}).join()).toContain("cycle");
    expect(tokenErrors({a:{$value:"{missing}"}}).join()).toContain("unknown token alias");
    expect(tokenErrors({a:{$type:"color",$value:"#fff",child:{$value:"#000"}}}).join()).toContain("cannot contain");
    expect(tokenErrors({})).not.toEqual([]);
    expect(tokenErrors({a:{$value:3}}).join()).toContain("missing token type");
  });
  test("token errors invalidate whole design-system coverage",()=>{
    put("tokens.json",'{"a":{"$value":"{missing}"}}');put("system.md","# System");
    const v=inspectDelivery(root,reqs(),{version:1,artifacts:[
      {id:"DA-001",kind:"tokens",path:"tokens.json",requirements:[],dependsOn:[]},
      {id:"DA-002",kind:"design-system",path:"system.md",requirements:["PS-002"],dependsOn:["DA-001"]}],
      slices:[{item:"R-001",domains:["design-system"],reason:"New component",artifacts:["DA-002"]}]});
    expect(v.artifacts.map(a=>a.state)).toEqual(["invalid","invalid"]);
  });
  const metric={metric:"Latency",unit:"ms",baseline:null,target:100,direction:"at-most",source:"Agreed telemetry"};
  test("planned target is never measured; observation needs a real source and release ID",()=>{
    expect(metricsOf({metrics:[metric]}).metrics[0]!.state).toBe("planned");
    expect(metricsOf({metrics:[{...metric,observation:{value:90}}]}).errors).not.toEqual([]);
    const observation={value:90,at:"2026-01-01",release:"test-release",source:"fixture metric"};
    const m=metricsOf({metrics:[{...metric,observation}]}).metrics[0]!;
    expect(m).toMatchObject({state:"met",observed:90,release:"test-release",observationSource:"fixture metric",observedAt:"2026-01-01"});
    expect(metricsOf({metrics:[{...metric,observation:{...observation,value:110}}]}).metrics[0]!.state).toBe("missed");
    expect(metricsOf({metrics:[{...metric,direction:"at-least",observation:{...observation,value:110}}]}).metrics[0]!.state).toBe("met");
    expect(metricsOf({metrics:[metric,metric]}).errors).not.toEqual([]);
  });
});
test("product gate reads actual item worktree rather than silently skipping its delivery index",()=>{
  const pm=join(root,"pm-main"), item=join(root,"item");
  mkdirSync(join(pm,"planning"),{recursive:true});mkdirSync(item,{recursive:true});
  const index={version:1,artifacts:[],slices:[]};
  writeFileSync(join(item,"delivery.json"),JSON.stringify(index));
  const script=resolve(import.meta.dir,"../../pm-specify/scripts/product.ts");
  const args=["bun",script,"gate","R-010","--root",pm,"--delivery-root",item];
  const failed=Bun.spawnSync(args,{stdout:"pipe",stderr:"pipe"});
  expect(failed.exitCode).toBe(1);
  expect(failed.stdout.toString()).toContain("no delivery scope");
  writeFileSync(join(item,"delivery.json"),JSON.stringify({...index,slices:[{item:"R-010",domains:[],reason:"Direct change",artifacts:[]}]}));
  expect(Bun.spawnSync(args,{stdout:"pipe",stderr:"pipe"}).exitCode).toBe(0);
  writeFileSync(join(pm,"delivery.json"),JSON.stringify(index));
  rmSync(join(item,"delivery.json"));
  const missing=Bun.spawnSync(args,{stdout:"pipe",stderr:"pipe"});
  expect(missing.exitCode).toBe(1);
  expect(missing.stdout.toString()).toContain("Adopted delivery.json missing");
});
test("shipped demonstration covers all domains, schema and portal without fabricated evidence",()=>{
  const demo=resolve(import.meta.dir,"../../../examples/demo");
  const {view}=loadDelivery(demo);
  expect(view.findings).toEqual([]);
  expect(view.slices[0]!.domains.sort()).toEqual(Object.keys(DOMAINS).sort());
  expect(view.artifacts.every(a=>a.state==="unreviewed")).toBe(true);
  expect(deliveryGate(view,"R-009").length).toBeGreaterThan(0);
  expect(Object.values(view.metrics).flat().every(m=>m.state==="planned")).toBe(true);
  const schema=JSON.parse(readFileSync(join(import.meta.dir,"../references/delivery.schema.json"),"utf8"));
  expect(validate(JSON.parse(readFileSync(join(demo,"delivery.json"),"utf8")),schema)).toEqual([]);
  const outcomeSchema=JSON.parse(readFileSync(join(import.meta.dir,"../references/outcome.schema.json"),"utf8"));
  expect(validate(JSON.parse(readFileSync(join(demo,"docs/delivery/outcomes.json"),"utf8")),outcomeSchema)).toEqual([]);
  expect(validate({metrics:[]},outcomeSchema)).not.toEqual([]);
  expect(validate({a:[{one:1,two:2},{two:2,one:1}]},{properties:{a:{uniqueItems:true}}})).not.toEqual([]);
  expect(validate("",{type:"string",minLength:1})).not.toEqual([]);
  // Status report exposes actual observed state, without modifying project files.
  expect(deliveryReport(loadDelivery(demo).view).trim()).toBe(readFileSync(join(demo,"docs/delivery/index.md"),"utf8").trim().replace(/\r\n/g,"\n"));
});
