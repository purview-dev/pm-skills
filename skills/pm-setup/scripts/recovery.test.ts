import { expect, test } from "bun:test";
import { gate } from "./gate.ts";
import { recovery, recoveryActions, type RecoveryFacts, type RecoverableCode } from "./recovery.ts";
const base: RecoveryFacts = { code: "owned-dirty", safe: true, scoped: true, capable: true, authorised: true, attempts: 0, limit: 2 };
test("every registered recovery respects interaction and permission", () => {
  for (const code of Object.keys(recoveryActions) as RecoverableCode[]) {
    const f = { ...base, code };
    expect(recovery("manual", f).action).toBe("ask");
    expect(recovery("manual", { ...f, approved: true }).action).toBe("recover");
    for (const mode of ["hybrid", "autonomous"] as const) {
      expect(recovery(mode, f).action).toBe("recover");
      expect(recovery(mode, { ...f, authorised: false }).action).toBe("ask");
      for (const flag of ["safe", "scoped", "capable"] as const)
        expect(recovery(mode, { ...f, [flag]: false }).action).toBe("stop");
    }
  }
});
test("terminal, unknown and approval blockers never execute", () => {
  for (const mode of ["manual", "hybrid", "autonomous"] as const) {
    for (const code of ["foreign-owner", "unsafe", "policy-denied", "unknown"] as const)
      expect(recovery(mode, { ...base, code, approved: true }).action).toBe("stop");
    for (const code of ["decision-required", "permission-required"] as const)
      expect(recovery(mode, { ...base, code }).action).toBe("ask");
  }
  expect(recovery("autonomous", { ...base, attempts: 2 }).action).toBe("stop");
  expect(() => recovery("autonomous", { ...base, attempts: -1 })).toThrow();
  expect(() => recovery("autonomous", { ...base, code: "toString" as RecoverableCode })).toThrow();
});
test("recovery never bypasses outer boundaries or claims success", () => {
  const f = { mode: "autonomous" as const, boundary: "stage" as const, authorised: true, blocked: true, recovery: base };
  expect(gate(f)).toMatchObject({ action: "recover", code: "owned-dirty", remediation: "verify-and-commit-owned-paths" });
  expect(gate({ ...f, foreign: true }).action).toBe("stop");
  expect(gate({ ...f, paused: true }).action).toBe("stop");
  expect(gate({ ...f, authorised: false }).action).toBe("ask");
  expect(gate({ ...f, boundary: "read" }).action).toBe("report");
  expect(gate({ ...f, boundary: "decision" }).action).toBe("ask");
  expect(gate({ ...f, boundary: "next" }).action).toBe("ask");
  expect(gate({ ...f, recovery: undefined }).action).toBe("stop");
  expect(gate({ ...f, blocked: false, recovery: undefined }).action).toBe("continue");
  expect(gate({ ...f, boundary: "next", blocked: false, recovery: undefined }).action).toBe("ask");
});
