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
