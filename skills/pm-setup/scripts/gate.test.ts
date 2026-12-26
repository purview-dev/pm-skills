import { expect, test } from "bun:test";
import { gate, type Facts } from "./gate.ts";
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
  expect(gate({...base,mode:"manual",boundary:"publish",explicit:true}).action).toBe("ask");
});
