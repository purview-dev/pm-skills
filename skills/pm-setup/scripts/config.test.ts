import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { applyConfig, ConfigError, DEFAULT_HANDOFFS, resetAll, SETTINGS, showConfig } from "./config.ts";

const template = readFileSync(join(import.meta.dir,"../references/pm-init/templates/config.md"), "utf8")
  .replaceAll("{{PM_ROOT}}", "planning/");
const ctx = { defaultBranch: "main" };

test("the pm-init template has every setting at its default", () => {
  const report = showConfig(template, ctx);
  expect(report.complete).toBe(true);
  expect(report.missing).toEqual([]);
  expect(report.invalid).toEqual([]);
  expect(report.allDefault).toBe(true);
  expect(report.handoffs.state).toBe("native");
  for (const setting of SETTINGS) {
    expect(report.settings[setting.key]!.present).toBe(true);
    expect(report.settings[setting.key]!.isDefault).toBe(true);
  }
});

test("missing sections and settings report incomplete and are created in canonical order", () => {
  const old = "# PM configuration\n\n## Limits\n\n- Max items in Next: 5\n\n## Last review\n\n- Date: never\n";
  const report = showConfig(old, ctx);
  expect(report.complete).toBe(false);
  expect(report.handoffs.state).toBe("missing");
  expect(report.missing).toContain("mode");
  expect(report.missing).toContain("landingMerge");
  const changes: Record<string, string | null> = {};
  for (const setting of SETTINGS) changes[setting.key] = setting.default(ctx);
  changes.handoffs = null;
  const result = applyConfig(old, changes, ctx);
  const text = result.text;
  const order = ["## Limits", "## Commits", "## Interaction", "## Landing", "## Last review"].map((heading) => text.indexOf(heading));
  expect(order.every((at) => at >= 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(text).toContain("- Mode: hybrid");
  expect(text).toContain("- Merge: manual");
  expect(text).toContain("| design | `pm-design` | `docs/specs/` |");
  expect(text).toContain("- Date: never");
  expect(showConfig(text, ctx).complete).toBe(true);
});

test("apply updates settings, reset restores defaults, and unrelated text stays byte for byte", () => {
  const custom = template
    .replace("## Limits", "## Limits\n\n<!-- keep this comment -->")
    .replace("- Mode: hybrid", "- Mode: manual")
    .replace("- Merge: manual", "- Merge: auto")
    .replace("- Export on commit: targeted", "- Export on commit: never");
  const updated = applyConfig(custom, {
    mode: "autonomous",
    maxNext: "8",
    reviewCadence: "10",
    landingCheckTimeout: "45",
    branchPattern: "work/<id>-<slug>",
  }, ctx);
  expect(updated.changed.sort()).toEqual(["branchPattern", "landingCheckTimeout", "maxNext", "mode", "reviewCadence"].sort());
  expect(updated.text).toContain("<!-- keep this comment -->");
  expect(updated.text).toContain("- Mode: autonomous");
  expect(updated.text).toContain("- Max items in Next: 8");
  expect(updated.text).toContain("- Review cadence: 10 days");
  expect(updated.text).toContain("- Check timeout: 45 minutes");
  expect(updated.text).toContain("- Branch name pattern: `work/<id>-<slug>`");
  expect(updated.text).toContain("- Merge: auto");

  const reset = applyConfig(updated.text, { mode: null, branchPattern: null, landingMerge: null }, ctx);
  expect(reset.changed.sort()).toEqual(["branchPattern", "landingMerge", "mode"]);
  expect(reset.text).toContain("- Mode: hybrid");
  expect(reset.text).toContain("- Merge: manual");
  expect(reset.text).toContain("- Branch name pattern: `feat/<id>-<slug>` (example: `feat/r-007-tenant-billing`)");
  expect(reset.text).toContain("<!-- keep this comment -->");
  expect(reset.text).toContain("- Export on commit: never");
});

test("reset-all restores the template defaults, including Handoffs rows and customizations", () => {
  const custom = template
    .replace("- Mode: hybrid", "- Mode: autonomous")
    .replace("- Merge: manual", "- Merge: auto")
    .replace("| design | `pm-design` | `docs/specs/` |", "| design | `my-design` | `specs/` |")
    .replace("- Max items in Next: 5", "- Max items in Next: 3");
  const result = resetAll(custom, ctx);
  expect(result.changed).toContain("mode");
  expect(result.changed).toContain("landingMerge");
  expect(result.changed).toContain("maxNext");
  expect(result.changed).toContain("handoffs");
  expect(result.text).toBe(template);
  expect(resetAll(template, ctx).changed).toEqual([]);
  expect(resetAll(template, ctx).text).toBe(template);
});

test("validation rejects invalid values without changing the text", () => {
  const bad: [string, string, RegExp][] = [
    ["mode", "sometimes", /Mode/],
    ["maxNext", "five", /whole number/],
    ["reviewCadence", "often", /days/],
    ["pmStateCommit", "auto", /always, ask, never/],
    ["exportOnCommit", "sometimes", /Export on commit/],
    ["landingHost", "gitlab", /Host/],
    ["landingMerge", "sometimes", /Merge/],
    ["landingMergeMethod", "fast", /Merge method/],
    ["landingCheckTimeout", "soon", /minutes/],
    ["landingFixAttempts", "two", /whole number/],
    ["branchPattern", "feat/no-id", /<id>/],
    ["pmBranch", "two words", /branch/],
  ];
  for (const [key, value, message] of bad) {
    expect(() => applyConfig(template, { [key]: value }, ctx)).toThrow(message);
  }
  expect(() => applyConfig(template, { nope: "1" }, ctx)).toThrow(ConfigError);
  expect(() => applyConfig(template, { handoffs: "custom" }, ctx)).toThrow(/reset/i);
});

test("works with CRLF, a BOM, and a custom PM branch default", () => {
  const crlf = `\uFEFF${template.replace(/\n/g, "\r\n")}`;
  const branch = { defaultBranch: "trunk" };
  expect(showConfig(crlf, branch).settings.pmBranch!.isDefault).toBe(false);
  const updated = applyConfig(crlf, { pmStateCommit: "ask", landingCheckTimeout: "5 minutes" }, branch);
  expect(updated.text.startsWith("\uFEFF")).toBe(true);
  expect(updated.text.replace(/\r\n/g, "")).not.toContain("\n");
  expect(updated.text).toContain("- PM state commit: ask");
  expect(updated.text).toContain("- Check timeout: 5 minutes");
  const reset = applyConfig(updated.text, { pmBranch: null }, branch);
  expect(reset.text).toContain("- PM branch: trunk");
  expect(reset.text.startsWith("\uFEFF")).toBe(true);
});

test("custom Handoffs rows are detected and preserved by scalar updates", () => {
  const custom = template.replace("| design | `pm-design` | `docs/specs/` |", "| design | `my-design` | `my/specs/` |");
  const report = showConfig(custom, ctx);
  expect(report.handoffs.state).toBe("custom");
  expect(report.complete).toBe(true);
  const updated = applyConfig(custom, { mode: "manual" }, ctx);
  expect(updated.text).toContain("| design | `my-design` | `my/specs/` |");
  const reset = applyConfig(updated.text, { handoffs: null }, ctx);
  expect(reset.changed).toEqual(["handoffs"]);
  expect(reset.text).toContain(DEFAULT_HANDOFFS[2]!);
});

test("targeted repairs never reopen valid non-default settings",()=>{
  const custom=template.replace("- Mode: hybrid","- Mode: autonomous")
    .replace("- Merge: manual","- Merge: auto")
    .replace("- Max items in Next: 5","- Max items in Next: 9")
    .replace("- Review cadence: 7 days","- Review cadence: invalid");
  const report=showConfig(custom,ctx);
  expect(report.repairKeys).toEqual(["reviewCadence"]);
  const fixed=applyConfig(custom,{reviewCadence:null},ctx);
  expect(fixed.changed).toEqual(["reviewCadence"]);
  expect(fixed.text).toBe(custom.replace("Review cadence: invalid","Review cadence: 7 days"));
  expect(showConfig(fixed.text,ctx).repairKeys).toEqual([]);
});
