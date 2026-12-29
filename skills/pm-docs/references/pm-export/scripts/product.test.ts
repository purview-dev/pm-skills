import { describe, expect, test } from "bun:test";
import { diffRequirements, gate, impact, itemContext, nextRequirementId, parseProduct, productProjection } from "./product.ts";
const fixture = () => new Map([
  ["SPECIFICATION.md","# Product\n\n[Context](specification/context.md)\n"],
  ["ROADMAP.md","# Roadmap\n\n## Next\n\n### R-001 Deliver\n"],
  ["specification/context.md","# Context\n\n## PS-001 Ownership\n\n- Status: agreed\n- Requirement: Respect ownership.\n- Source: User\n- Delivery items: R-001\n- Acceptance: AC-001 | property | Ownership invariant.\n\n## PS-002 Export\n\n- Status: agreed\n- Requirement: Export permitted content.\n- Source: User\n- Dependencies: PS-001\n- Acceptance: AC-001 | unit | Rights validated.\n"],
]);
describe("product traceability",()=>{
  test("optional book, deterministic next ID and impact",()=>{
    expect(productProjection(new Map())).toBeNull();
    const p=parseProduct(fixture());
    expect(p.findings).toEqual([]);
    expect(nextRequirementId(p.requirements)).toBe("PS-003");
    expect(impact(p.requirements,"PS-001").map(r=>r.id)).toEqual(["PS-001","PS-002"]);
    expect(p.coverage[0].state).toBe("planned");
  });
  test("context and deterministic change impact",()=>{
    const f=fixture(), before=parseProduct(f);
    expect(itemContext(before.requirements,"R-001").map(r=>r.id)).toEqual(["PS-001"]);
    f.set("specification/context.md",f.get("specification/context.md")!.replace("Respect ownership.","Consent required."));
    expect(diffRequirements(before.requirements,parseProduct(f).requirements).changed[0].affected).toEqual(["PS-001","PS-002"]);
  });
  test("evidence gates exact item, fingerprint and revision",()=>{
    const files=fixture();
    const p=parseProduct(files);
    expect(gate(p,"R-001")).toHaveLength(1);
    const hash=p.requirements[0].fingerprint;
    files.set("specification/EVIDENCE.md",`# Evidence\n\n- Evidence: PS-001/AC-001 | R-001 | verified | ${hash} | aaaaaaa | test passed | none\n`);
    expect(gate(parseProduct(files),"R-001","aaaaaaa")).toEqual([]);
    expect(gate(parseProduct(files),"R-001","bbbbbbb")).toHaveLength(1);
    expect(parseProduct(files).coverage[0].state).toBe("verified");
    files.set("specification/context.md",files.get("specification/context.md")!.replace("Respect ownership.","Explicit consent."));
    expect(gate(parseProduct(files),"R-001","aaaaaaa")).toHaveLength(1);
    expect(parseProduct(files).coverage[0].state).toBe("planned");
  });
  test("reject cycles and invalid item links",()=>{
    const f=fixture();
    f.set("specification/context.md",f.get("specification/context.md")!.replace("- Source: User","- Source: User\n- Dependencies: PS-002").replace("R-001","R-999"));
    expect(parseProduct(f).findings.map(x=>x.message)).toContain("Requirement dependency cycle.");
    expect(parseProduct(f).findings.map(x=>x.message)).toContain("Unknown delivery item R-999.");
  });
  test("last failure overrides pass; no release from verified",()=>{
    const f=fixture(), hash=parseProduct(f).requirements[0].fingerprint;
    f.set("specification/EVIDENCE.md",`# Evidence\n\n- Evidence: PS-001/AC-001 | R-001 | verified | ${hash} | aaaaaaa | tests | none\n- Evidence: PS-001/AC-001 | R-001 | failed | ${hash} | bbbbbbb | regression | none\n`);
    expect(gate(parseProduct(f),"R-001")).toHaveLength(1);
    expect(parseProduct(f).coverage[0].state).toBe("planned");
  });
});
