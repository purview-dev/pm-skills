import { expect, test } from "bun:test";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { checkReceipt, receiptRequired, type Receipt } from "./receipt.ts";

const render=(r:Receipt)=>"# Verification receipt\n\n```json\n"+JSON.stringify(r)+"\n```\n";
function fixture(body:(root:string,put:(path:string,value:string)=>void,git:(...args:string[])=>string,r:Receipt)=>void){
  const root=mkdtempSync(join(tmpdir(),"pm-receipt-"));
  const git=(...args:string[])=>execFileSync("git",["-C",root,...args],{encoding:"utf8"}).trim();
  const put=(path:string,value:string)=>{const file=join(root,path);mkdirSync(dirname(file),{recursive:true});writeFileSync(file,value);};
  try {
    git("init","-q","-b","main");git("config","user.name","Test");git("config","user.email","test@example.invalid");git("config","commit.gpgsign","false");
    put("src.ts","export const value=1;");put("planning/config.md","- Rules version: 26\n");
    git("add",".");git("commit","-qm","implementation");
    body(root,put,git,{item:"R-001",revision:git("rev-parse","HEAD"),profile:"standard",checks:[{name:"tests",command:"bun test",outcome:"passed",required:true,evidence:"1 passed"}],review:{mode:"self",findings:[]},requirements:[],acceptance:"not-required"});
  } finally{rmSync(root,{recursive:true,force:true});}
}
test("current receipt survives PM-only completion commit but not dirty or committed source change",()=>{
  fixture((root,put,git,r)=>{
    expect(checkReceipt(root,"planning","R-001").length>0).toBe(true);
    put("planning/assurance/R-001.md",render(r));
    expect(checkReceipt(root,"planning","R-001")).toEqual([]);
    git("add",".");git("commit","-qm","completion");
    expect(checkReceipt(root,"planning","R-001")).toEqual([]);
    put("src.ts","export const value=2;");
    expect(checkReceipt(root,"planning","R-001").length>0).toBe(true);
    git("add",".");git("commit","-qm","fix after verification");
    expect(checkReceipt(root,"planning","R-001").some(x=>x.includes("changed"))).toBe(true);
  });
});
test("failed or unrun mandatory checks, major findings and pending acceptance block",()=>{
  fixture((root,put,git,r)=>{
    r.checks.push({name:"integration",command:"bun test integration",outcome:"not-run",required:true,evidence:"service unavailable"});
    r.review.findings.push({severity:"major",status:"deferred",detail:"missing permission check"});
    r.acceptance="pending";
    const errors=checkReceipt(root,"planning","R-001",render(r));
    expect(errors.length).toBe(3);
    expect(receiptRequired("- Rules version: 26\n")).toBe(true);
    expect(receiptRequired("- Rules version: 25\n")).toBe(false);
  });
});
test("a newly linked criterion without matching current evidence blocks shipping",()=>{
  fixture((root,put,git,r)=>{
    put("planning/SPECIFICATION.md","# Product\n\n[Area](specification/area.md)\n");
    put("planning/NOW.md","- Item: R-001 Test\n");
    put("planning/specification/area.md","# Area\n\n## PS-001 Behaviour\n\n- Status: agreed\n- Requirement: Test behaviour.\n- Delivery items: R-001\n- Acceptance: AC-001 | unit | Test it.\n");
    expect(checkReceipt(root,"planning","R-001",render(r)).some(x=>x.includes("no current passing evidence"))).toBe(true);
  });
});
test("changed linked dependency context cannot inherit the old receipt",()=>{
  fixture((root,put,git,r)=>{
    put("planning/SPECIFICATION.md","# Product\n\n[Area](specification/area.md)\n");
    put("planning/NOW.md","- Item: R-001 Test\n");
    put("planning/specification/area.md","# Area\n\n## PS-001 Behaviour\n\n- Status: agreed\n- Requirement: Test behaviour.\n- Delivery items: R-001\n- Dependencies: PS-002\n- Acceptance: AC-001 | unit | Test it.\n\n## PS-002 Constraint\n\n- Status: agreed\n- Requirement: New constraint.\n");
    r.requirements=[{id:"PS-001",fingerprint:"old"},{id:"PS-002",fingerprint:"old"}];
    expect(checkReceipt(root,"planning","R-001",render(r)).some(x=>x.includes("requirement context changed"))).toBe(true);
  });
});
