import { expect, test } from "bun:test";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gate, handoff, type Facts } from "./gate.ts";
const base: Facts={mode:"hybrid",boundary:"stage",authorised:true};
test("manual prompts; hybrid and autonomous continue known stages",()=>{
  expect(gate({...base,mode:"manual"}).action).toBe("ask");
  expect(gate({...base,mode:"manual",userApproved:true}).action).toBe("continue");
  expect(gate(base).action).toBe("continue");
  expect(gate({...base,mode:"autonomous"}).action).toBe("continue");
});
test("all modes respect pauses, foreign owners, blockers and unanswered decisions",()=>{
  for (const mode of ["manual","hybrid","autonomous"] as const) {
    for (const flag of ["paused","foreign","blocked"] as const)
      expect(gate({...base,mode,[flag]:true,userApproved:true}).action).toBe("stop");
    expect(gate({...base,mode,unresolved:true}).action).toBe("ask");
    expect(gate({...base,mode,authorised:false}).action).toBe("ask");
    expect(gate({...base,mode,boundary:"decision"}).action).toBe("ask");
  }
});
test("shipping and next item are separately scoped",()=>{
  for (const boundary of ["publish","merge","next"] as const)
    expect(gate({...base,mode:"autonomous",boundary,authorised:false}).action).toBe("ask");
  expect(gate({...base,mode:"autonomous",boundary:"next"}).action).toBe("ask");
  expect(gate({...base,mode:"autonomous",boundary:"next",batch:true}).action).toBe("continue");
});
test("read only route never authorises writes; task-level manual is optional",()=>{
  expect(gate({...base,boundary:"read",foreign:true,authorised:false}).action).toBe("report");
  expect(gate({...base,boundary:"task",mode:"manual",taskApproval:true}).action).toBe("ask");
  expect(gate({...base,boundary:"task",mode:"manual"}).action).toBe("continue");
});

test("explicit local operations and safe priorities do not ask twice",()=>{
  for (const mode of ["manual","hybrid","autonomous"] as const) {
    for (const boundary of ["operation","switch"] as const) {
      const facts={...base,mode,boundary,explicit:true,safeBoundary:true};
      expect(gate(facts).action).toBe("continue");
      expect(gate({...facts,unresolved:true}).action).toBe("ask");
      expect(gate({...facts,authorised:false}).action).toBe("ask");
      expect(gate({...facts,foreign:true}).action).toBe("stop");
      expect(gate({...facts,paused:true}).action).toBe("stop");
    }
    expect(gate({...base,mode,boundary:"switch",explicit:true,safeBoundary:false}).action).toBe("stop");
    expect(gate({...base,mode,boundary:"switch",safeBoundary:true}).action).toBe("ask");
  }
  expect(gate({...base,mode:"manual",boundary:"publish",explicit:true}).action).toBe("continue");
  expect(gate({...base,mode:"manual",boundary:"publish",explicit:true,authorised:false}).action).toBe("ask");
});

test("completed setup or strategy reports without launching the paused item or asking for a command",()=>{
  for (const mode of ["manual","hybrid","autonomous"] as const) {
    const facts={...base,mode,boundary:"complete" as const,operationComplete:true,requestedContinuation:false,authorised:false,paused:true,criteria:["Installed rules current"],artifacts:[],evidence:[{criterion:"Installed rules current",source:"section.ts",observed:"current",passed:true}]};
    expect(handoff(facts).action).toBe("report");
    expect(handoff({...facts,requestedContinuation:true}).action).toBe("stop");
    expect(handoff({...facts,requestedContinuation:true,paused:false,authorised:true,explicit:true}).action).toBe("continue");
    expect(handoff({...facts,boundary:"read",requestedContinuation:true}).action).toBe("report");
  }
});

test("explicit single next item is not an unattended batch; no implicit next item",()=>{
  expect(gate({...base,boundary:"next",explicit:true}).action).toBe("continue");
  expect(gate({...base,boundary:"next"}).action).toBe("ask");
  expect(gate({...base,mode:"manual",boundary:"stage",explicit:true}).action).toBe("continue");
  expect(gate({...base,mode:"manual",boundary:"stage"}).action).toBe("ask");
});

test("unknown or unsafe gate facts fail closed",()=>{
  expect(()=>gate({...base,explicit:"true" as unknown as boolean})).toThrow();
  expect(gate({...base,boundary:"switch",safeBoundary:false,explicit:true,recovery:{
    code:"owned-dirty",safe:true,scoped:true,capable:true,authorised:true,attempts:0,limit:2
  }}).action).toBe("stop");
});

test("a rejected fact names the values a caller may send",()=>{
  // Observed in a behavioural run: a host agent sent boundary "final" and got
  // only "Invalid mode, boundary or authorisation.", then guessed again.
  expect(()=>gate({...base,boundary:"final" as never})).toThrow(/expected read, operation, switch, stage, task, decision, complete, publish, merge or next/);
  expect(()=>gate({...base,mode:"auto" as never})).toThrow(/expected manual, hybrid or autonomous/);
  expect(()=>gate({...base,authorised:"yes" as never})).toThrow(/authorised must be a boolean/);
});

test("completion rejects missing, failed and duplicated evidence before continuation",()=>{
  const facts={...base,boundary:"complete" as const,operationComplete:true,requestedContinuation:false,criteria:["Tests pass"],artifacts:[]};
  const observation={criterion:"Tests pass",source:"bun test",observed:"12 passed, 0 failed",passed:true};
  for(const evidence of [undefined,[],[{...observation,passed:false}],[{...observation,source:" "}],[observation,observation]]) {
    expect(handoff({...facts,evidence}).action).toBe("stop");
    expect(handoff({...facts,evidence,requestedContinuation:true}).action).toBe("stop");
  }
  expect(handoff({...facts,evidence:[observation]}).action).toBe("report");
  expect(handoff({...facts,criteria:["Tests pass","Review complete"],evidence:[observation]}).action).toBe("stop");
  expect(handoff({...facts,criteria:undefined,evidence:[observation]}).action).toBe("stop");
  expect(handoff({...facts,artifacts:undefined,evidence:[observation]}).action).toBe("stop");
  expect(handoff({...facts,operationComplete:false,mode:"hybrid"}).action).toBe("report");
});

test("file evidence is checked at completion, not trusted as a self-report",()=>{
  const root=mkdtempSync(join(tmpdir(),"pm-proof-"));
  try {
    const file=join(root,"brief.md"), content="# Agreed brief\n";
    writeFileSync(file,content);
    const f={...base,boundary:"complete" as const,operationComplete:true,requestedContinuation:false,criteria:["Brief saved"],artifacts:["brief.md"]};
    const evidence={criterion:"Brief saved",source:"brief.md",observed:"Agreed brief",passed:true};
    const proof={path:"brief.md",contains:"Agreed brief",sha256:createHash("sha256").update(content).digest("hex")};
    expect(gate(f).action).toBe("stop");
    expect(handoff({...f,evidence:[evidence]},root).action).toBe("stop");
    expect(handoff({...f,artifacts:["brief.md","missing.md"],evidence:[{...evidence,file:proof}]},root).action).toBe("stop");
    expect(handoff({...f,evidence:[{...evidence,file:proof}]},root).action).toBe("report");
    for(const invalid of [{...proof,path:"missing.md"},{...proof,path:"../brief.md"},{...proof,path:file},{...proof,contains:"Not agreed"},{path:"brief.md"},{...proof,sha256:"0".repeat(64)}])
      expect(handoff({...f,evidence:[{...evidence,file:invalid}]},root).action).toBe("stop");
    writeFileSync(file,"# changed\n");
    expect(handoff({...f,evidence:[{...evidence,file:proof}]},root).action).toBe("stop");
  } finally { rmSync(root,{recursive:true,force:true}); }
});

test("completed reports cannot conceal blocked or unresolved requested work",()=>{
  const f={...base,boundary:"complete" as const,operationComplete:true,requestedContinuation:false,criteria:["Outcome observed"],artifacts:[],evidence:[{
    criterion:"Outcome observed",source:"tool result",observed:"Actual result",passed:true
  }]};
  expect(handoff({...f,blocked:true}).action).toBe("stop");
  expect(handoff({...f,unresolved:true}).action).toBe("stop");
  expect(handoff({...f,boundary:"read",evidence:[]}).action).toBe("stop");
  expect(handoff({...f,boundary:"read"}).action).toBe("report");
});

test("a settled explicit decision never asks for the same approval again",()=>{
  for(const mode of ["manual","hybrid","autonomous"] as const) {
    const f={...base,mode,boundary:"decision" as const,explicit:true};
    expect(gate(f).action).toBe("continue");
    expect(gate({...f,unresolved:true}).action).toBe("ask");
    expect(gate({...f,authorised:false}).action).toBe("ask");
    expect(gate({...f,paused:true}).action).toBe("stop");
    expect(gate({...f,explicit:false,userApproved:true}).action).toBe("continue");
  }
});
