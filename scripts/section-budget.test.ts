import { describe, expect, it } from "bun:test";

import { SECTION_LIMIT, sectionBudgetErrors } from "./section-budget.ts";

const START = "<!-- pm-skills:start version=21 -->\n";
const END = "<!-- pm-skills:end -->";
const KEPT = ["## Rule files", "## Read before deciding (mandatory)", "## Non-interruption rules (mandatory)"];

/** A section of exactly `size` LF characters, start marker to end marker, holding the given headings. */
function sectionOf(size: number, headings = KEPT): string {
  const body = `${headings.join("\n\n")}\n\n`;
  const pad = size - START.length - body.length - END.length - 1;
  return `${START}${body}${"x".repeat(pad)}\n${END}`;
}

describe("section budget", () => {
  it("has a 15,000 character limit", () => {
    expect(SECTION_LIMIT).toBe(15_000);
  });

  it("passes a section at the limit with the kept headings", () => {
    const section = sectionOf(15_000);
    expect(section.length).toBe(15_000);
    expect(sectionBudgetErrors(section)).toEqual([]);
  });

  it("fails one character over", () => {
    expect(sectionBudgetErrors(sectionOf(15_001))).toEqual([
      "AGENTS-section.md: 15001 characters, over the 15,000 limit (ADR-022)",
    ]);
  });

  it("counts CRLF as LF", () => {
    expect(sectionBudgetErrors(sectionOf(15_000).replace(/\n/g, "\r\n"))).toEqual([]);
  });

  it("reports each missing kept heading", () => {
    const section = sectionOf(1_000, ["## Rule files", "## Non-interruption rules (mandatory)"]);
    expect(sectionBudgetErrors(section)).toEqual(["AGENTS-section.md: missing ## Read before deciding (mandatory)"]);
  });

  it("does not take a heading inside a line as the kept heading", () => {
    const section = sectionOf(1_000, ["## Rule files", "## Non-interruption rules (mandatory)", "see ## Read before deciding (mandatory)"]);
    expect(sectionBudgetErrors(section)).toEqual(["AGENTS-section.md: missing ## Read before deciding (mandatory)"]);
  });

  it("ignores text outside the markers", () => {
    expect(sectionBudgetErrors(`${"y".repeat(500)}\n${sectionOf(15_000)}\n${"z".repeat(500)}\n`)).toEqual([]);
  });
});
