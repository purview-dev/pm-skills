import { describe, expect, it } from "bun:test";

import { AGENTS_TOP_LIMIT, agentsTop, agentsTopErrors } from "./agents-top.ts";

const MARKER = "<!-- pm-skills:start -->";
const DEV = "docs/wiki/contributing/Development.md";
const all = () => true;
const sized = (n: number) => {
  const head = "# A\n\n";
  return head + "x".repeat(n - head.length) + MARKER;
};

describe("agentsTop", () => {
  it("returns the text before the marker with LF line endings", () => {
    expect(agentsTop(`# A\r\n\r\nB\r\n${MARKER}\r\nrest`)).toBe("# A\n\nB\n");
  });
});

describe("agentsTopErrors", () => {
  it("passes a short top part", () => {
    expect(agentsTopErrors(`# A\n\nSee [Dev](${DEV}).\n\n${MARKER}`, all, [DEV])).toEqual([]);
  });

  it("fails over the limit", () => {
    expect(AGENTS_TOP_LIMIT).toBe(3000);
    expect(agentsTopErrors(sized(3001), all, [])).toEqual([
      "AGENTS.md: the part above the managed section is 3,001 characters (limit 3,000)",
    ]);
    expect(agentsTopErrors(sized(3000), all, [])).toEqual([]);
  });

  it("counts CRLF as LF", () => {
    const text = `# A\r\n${"x\r\n".repeat(1400)}${MARKER}`;
    expect(text.indexOf(MARKER)).toBe(4205);
    expect(agentsTopErrors(text, all, [])).toEqual([]);
  });

  it("fails a missing link target", () => {
    const missing = "docs/wiki/contributing/Nope.md";
    expect(agentsTopErrors(`[X](${missing})\n${MARKER}`, (p) => p !== missing, [])).toEqual([
      `AGENTS.md: links to missing ${missing}`,
    ]);
  });

  it("strips anchors", () => {
    const seen: string[] = [];
    agentsTopErrors(`[H](${DEV}#hooks) [L](./${DEV})\n${MARKER}`, (p) => (seen.push(p), true), [DEV]);
    expect(seen).toEqual([DEV]);
  });

  it("ignores external links", () => {
    const seen: string[] = [];
    agentsTopErrors(`[a](https://x) [b](mailto:a@b) [c](#local)\n${MARKER}`, (p) => (seen.push(p), true), []);
    expect(seen).toEqual([]);
  });

  it("fails an unindexed page", () => {
    const conventions = "docs/wiki/contributing/Conventions.md";
    expect(agentsTopErrors(`[Dev](${DEV})\n${MARKER}`, all, [DEV, conventions])).toEqual([
      `AGENTS.md: the index does not link ${conventions}`,
    ]);
  });

  it("missing marker", () => {
    expect(agentsTop("# A\n")).toBeNull();
    expect(agentsTopErrors("# A\n", all, [DEV])).toEqual(["AGENTS.md: no pm-skills start marker"]);
  });
});
