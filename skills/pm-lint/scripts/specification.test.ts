import { describe, expect, test } from "bun:test";
import { checkSpecification } from "./specification.ts";

const area = (id: string, status = "agreed", extra = "") =>
  `# Context\n\n## ${id} Context-aware behaviour\n\n- Status: ${status}\n- Requirement: Respect user context.\n${extra}`;
const fixture = () => new Map([
  ["SPECIFICATION.md", "# Product\n\n[Context](specification/context.md)\n"],
  ["specification/context.md", area("PS-001")],
  ["specification/DISCOVERY.md", "# Discovery\n\n- Status: active\n- Session: main\n- Area: specification/context.md\n- Open question: Which context applies?\n- Next action: Ask the question.\n"],
]);

describe("product specification", () => {
  test("is optional and accepts a saved discovery checkpoint", () => {
    expect(checkSpecification(new Map())).toEqual([]);
    expect(checkSpecification(fixture())).toEqual([]);
  });
  test("flags missing area, duplicate IDs and invalid status", () => {
    const files = fixture();
    files.set("specification/duplicate.md", area("PS-001", "maybe"));
    const rules = checkSpecification(files).map((issue) => issue.rule);
    expect(rules).toContain("specification/index");
    expect(rules).toContain("specification/id-unique");
    expect(rules).toContain("specification/requirement");
  });
  test("rejects missing or cyclic supersession", () => {
    const files = fixture();
    files.set("specification/context.md", area("PS-001", "superseded", "- Replaced by: PS-001\n"));
    expect(checkSpecification(files).some((issue) => issue.rule === "specification/requirement")).toBe(true);
  });
  test("rejects malformed resume state", () => {
    const files = fixture();
    files.set("specification/DISCOVERY.md", "# Discovery\n\n- Status: active\n");
    expect(checkSpecification(files).some((issue) => issue.rule === "specification/checkpoint")).toBe(true);
  });
});
