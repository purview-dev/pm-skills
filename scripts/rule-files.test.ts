import { describe, expect, it } from "bun:test";

import { parseRuleFiles, ruleFileErrors } from "./rule-files.ts";

const index = [
  "## Rule files",
  "",
  "| File | Holds |",
  "| --- | --- |",
  "| `upgrade.md` | Upgrading before work resumes, Rules version, Skills version, Legacy version |",
  "| `formats.md` | Inbox file, Brief, ADR, Engineering file |",
  "| `git.md` | Committing PM state, Completion rides the branch, Feature branches, PM sync, Pull latest, PM base |",
  "| `rules.md` | Quick capture, Reference legend |",
  "",
].join("\n");
const section = `# Section\n\n${index}\n## Shared definitions\n`;
const all = new Set(["upgrade.md", "formats.md", "git.md", "rules.md"]);
const skill = (...lines: string[]) => [{ path: "skills/pm-x/SKILL.md", text: lines.join("\n") }];
const check = (...lines: string[]) => ruleFileErrors(section, skill(...lines), all);
const moved = (line: number, term: string, file: string) =>
  `skills/pm-x/SKILL.md:${line}: ${term} moved to references/${file}; cite it there`;

describe("rule files index", () => {
  it("parses the index", () => {
    const map = parseRuleFiles(section)!;
    expect(map.get("PM sync")).toBe("git.md");
    expect(map.get("Quick capture")).toBe("rules.md");
  });

  it("parses the index with CRLF line endings", () => {
    expect(parseRuleFiles(section.replace(/\n/g, "\r\n"))).toEqual(parseRuleFiles(section));
  });

  it("reports a missing index", () => {
    expect(ruleFileErrors("# x\n", [], new Set())).toContain("AGENTS-section.md: missing ## Rule files index");
  });

  it("reports a listed file that is missing", () => {
    expect(ruleFileErrors(section, [], new Set(["upgrade.md", "formats.md", "rules.md"]))).toEqual([
      "AGENTS-section.md: Rule files lists git.md, which is missing",
    ]);
  });
});

describe("rule files citations", () => {
  it("reports a cited reference that is missing", () => {
    expect(check("a", "b", "(<pm-setup skill>/references/nope.md: PM sync)")).toEqual([
      "skills/pm-x/SKILL.md:3: cites references/nope.md, which is missing",
    ]);
  });

  it("flags every old citation form", () => {
    expect(
      check(
        "(rules: Committing PM state)",
        "(rules: **Completion rides the branch**)",
        "(Shared definitions: Inbox file)",
        "the **PM base** (Shared definitions) applies",
        "(Committing PM state, step 6)",
        "(Feature branches, rule 4)",
        "(see the README; rules: Pull latest)",
      ),
    ).toEqual([
      moved(1, "Committing PM state", "git.md"),
      moved(2, "Completion rides the branch", "git.md"),
      moved(3, "Inbox file", "formats.md"),
      moved(4, "PM base", "git.md"),
      moved(5, "Committing PM state", "git.md"),
      moved(6, "Feature branches", "git.md"),
      moved(7, "Pull latest", "git.md"),
    ]);
  });

  it("accepts the new citation form", () => {
    expect(check("(<pm-setup skill>/references/git.md: Committing PM state)")).toEqual([]);
  });

  it("does not flag a staying term that starts with a moved term", () => {
    expect(check("(Shared definitions: ADR IDs)")).toEqual([]);
  });

  it("ignores in-line bold and prose", () => {
    expect(check("run **Pull latest** first; a brief exists")).toEqual([]);
  });

  it("flags a Follow-the paragraph that names a moved section without its file", () => {
    expect(check("Follow the Feature branches and Committing PM state in", "the pm-skills section.")).toEqual([
      moved(1, "Feature branches", "git.md"),
      moved(1, "Committing PM state", "git.md"),
    ]);
    expect(
      check("Follow the rules in the pm-skills section, and", "<pm-setup skill>/references/git.md (Feature branches, Committing PM state)."),
    ).toEqual([]);
  });

  it("flags a citation wrapped across lines", () => {
    expect(check("Follow the Persistence, Committing", "PM state, and Asking the user.", "", "Run it (rules:", "Feature branches) now.")).toEqual([
      moved(1, "Committing PM state", "git.md"),
      moved(4, "Feature branches", "git.md"),
    ]);
  });

  it("flags a citation where Shared definitions wraps", () => {
    expect(check("- The legend (Shared", "  definitions: Reference legend) is printed.", "", "- a **Quick capture** (Shared", "  definitions), in")).toEqual([
      moved(1, "Reference legend", "rules.md"),
      moved(4, "Quick capture", "rules.md"),
    ]);
  });

  it("flags every bold term in a list before (Shared definitions)", () => {
    expect(check("from **PM sync**, and **Pull latest** (Shared definitions).")).toEqual([
      moved(1, "PM sync", "git.md"),
      moved(1, "Pull latest", "git.md"),
    ]);
  });

  it("flags a moved term pointed at Shared definitions in prose", () => {
    expect(check("Write the file in the **Inbox file** format from Shared definitions.", "", "Each brief (Shared definitions) holds it.")).toEqual([
      moved(1, "Inbox file", "formats.md"),
      moved(3, "Brief", "formats.md"),
    ]);
    expect(check("Evaluate **Review due** (Shared definitions).")).toEqual([]);
  });

  it("flags a prose citation that ends in a colon", () => {
    expect(check("Write the file in the **Inbox file**", "   format from Shared definitions:", "   - `## Idea` holds it.")).toEqual([
      moved(1, "Inbox file", "formats.md"),
    ]);
  });

  it("does not flag a prose term before a citation of a staying rule", () => {
    expect(check("Read the accepted ADR titles in the folder (Shared definitions: **Read before deciding**).")).toEqual([]);
  });

  it("flags a prose citation even when the paragraph cites the file elsewhere", () => {
    expect(check("Fetch (`<pm-setup skill>/references/git.md`: PM sync). Then run pull latest first (Shared definitions).")).toEqual([
      moved(1, "Pull latest", "git.md"),
    ]);
  });

  it("flags a see-citation", () => {
    expect(check("the add and commit of one PM commit (see **Committing PM state**), and")).toEqual([
      moved(1, "Committing PM state", "git.md"),
    ]);
  });

  it("flags a citation wrapped onto an indented line", () => {
    expect(check("- Run the upgrade check (rules: Upgrading before work", "  resumes). Then stop.")).toEqual([
      moved(1, "Upgrading before work resumes", "upgrade.md"),
    ]);
  });

  it("flags moved material left in the section", () => {
    const left = `${section}\nVersion 11 adds the stack.\n\n## Feature branches (mandatory)\n`;
    const lines = left.split("\n");
    expect(ruleFileErrors(left, [], all)).toEqual([
      `AGENTS-section.md:${lines.indexOf("Version 11 adds the stack.") + 1}: Version 11 adds the stack. belongs in references/upgrade.md`,
      `AGENTS-section.md:${lines.indexOf("## Feature branches (mandatory)") + 1}: ## Feature branches (mandatory) belongs in references/git.md`,
    ]);
  });
});

describe("rule files: Shared definitions moved to rules.md", () => {
  const coreIndex = index.replace(
    "| `rules.md` | Quick capture, Reference legend |",
    "| `rules.md` | Shared definitions, Challenge protocol, Quick capture, Reference legend |",
  );
  const core = `# Section\n\n${coreIndex}\n## Read before deciding (mandatory)\n`;
  const checkCore = (...lines: string[]) => ruleFileErrors(core, skill(...lines), all);

  it("flags a (Shared definitions: <Term>) citation of a term the index does not list", () => {
    expect(checkCore("(Shared definitions: Claimable)")).toEqual([moved(1, "Shared definitions", "rules.md")]);
  });

  it("flags a bare (Shared definitions) citation", () => {
    expect(checkCore("a claim (Shared definitions)")).toEqual([moved(1, "Shared definitions", "rules.md")]);
  });

  it("accepts the rules.md citation form", () => {
    expect(checkCore("(<pm-setup skill>/references/rules.md: Claimable)")).toEqual([]);
  });

  it("flags a moved section heading left in the section", () => {
    const left = `${core}\n## Challenge protocol (mandatory)\n`;
    const line = left.split("\n").indexOf("## Challenge protocol (mandatory)") + 1;
    expect(ruleFileErrors(left, [], all)).toEqual([
      `AGENTS-section.md:${line}: ## Challenge protocol (mandatory) belongs in references/rules.md`,
    ]);
  });
});
describe("rule files: tables", () => {
  it("checks each table row on its own, so an index row naming Shared definitions does not flag the rows above it", () => {
    const coreIndex = index.replace(
      "| `rules.md` | Quick capture, Reference legend |",
      "| `rules.md` | Shared definitions, Quick capture, Reference legend |",
    );
    const core = `# Section\n\n${coreIndex}\n## Read before deciding (mandatory)\n`;
    expect(ruleFileErrors(core, [{ path: "skills/pm-setup/references/AGENTS-section.md", text: core }], all)).toEqual([]);
  });

  it("still flags an old citation inside a table row", () => {
    expect(check("| `pm-lint` | Lint | Every PM commit runs it (rules: Committing PM state, step 6) |")).toEqual([
      moved(1, "Committing PM state", "git.md"),
    ]);
  });
});
describe("rule files: a file citing itself", () => {
  it("does not flag a reference file citing a term it holds", () => {
    const coreIndex = index.replace(
      "| `rules.md` | Quick capture, Reference legend |",
      "| `rules.md` | Shared definitions, Quick capture, Reference legend |",
    );
    const core = `# Section\n\n${coreIndex}\n`;
    const own = [{ path: "skills/pm-setup/references/rules.md", text: "Write a named reference (Shared definitions) here.\n" }];
    expect(ruleFileErrors(core, own, all)).toEqual([]);
    const other = [{ path: "skills/pm-setup/references/git.md", text: "Write a named reference (Shared definitions) here.\n" }];
    expect(ruleFileErrors(core, other, all)).toEqual([
      "skills/pm-setup/references/git.md:1: Shared definitions moved to references/rules.md; cite it there",
    ]);
  });
});