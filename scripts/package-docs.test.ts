import { describe, expect, it } from "bun:test";

import { dependencySpecs, specDrift } from "./package-docs.ts";

const snippet = [
  "```json",
  "{",
  '  "dependencies": { "@purview-dev/pm-docs-site": "latest" }',
  "}",
  "```",
].join("\n");

describe("package docs dependency", () => {
  it("finds the spec in a dependency line", () => {
    expect(dependencySpecs(snippet)).toEqual(["latest"]);
  });

  it("reports nothing when every example depends on latest", () => {
    expect(specDrift("README.md", snippet)).toEqual([]);
  });

  it("reports a pinned version and names the policy", () => {
    const pinned = snippet.replace('"latest"', '"0.1.0-pre.11"');

    expect(specDrift("README.md", pinned)).toEqual([
      'README.md: depends on @purview-dev/pm-docs-site "0.1.0-pre.11"; the policy is "latest"',
    ]);
  });

  it("reports a file with no example", () => {
    expect(specDrift("README.md", "no example here")).toEqual([
      'README.md: no "@purview-dev/pm-docs-site": "latest" example',
    ]);
  });
});
