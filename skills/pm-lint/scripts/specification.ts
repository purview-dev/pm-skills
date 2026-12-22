import { parseLines } from "./markdown.ts";

// Cross-file invariants for the optional product book.
export interface SpecificationIssue {
  file: string;
  line: number;
  rule: string;
  message: string;
}

export function checkSpecification(files: Map<string, string>): SpecificationIssue[] {
  const issues: SpecificationIssue[] = [];
  const ids = new Map<string, { file: string; line: number; replacement?: string }>();
  const add = (file: string, line: number, rule: string, message: string) => issues.push({ file, line, rule, message });
  const areas = [...files.keys()].filter((file) => /^specification\/[^/]+\.md$/.test(file) && !["specification/DISCOVERY.md","specification/EVIDENCE.md","specification/DISCOVERY-JOURNAL.md"].includes(file));
  const index = files.get("SPECIFICATION.md");
  if (!index && (areas.length || files.has("specification/DISCOVERY.md") || files.has("specification/EVIDENCE.md") || files.has("specification/DISCOVERY-JOURNAL.md"))) {
    add(areas[0] ?? (files.has("specification/DISCOVERY.md") ? "specification/DISCOVERY.md" : "specification/EVIDENCE.md"), 1, "specification/index", "Missing SPECIFICATION.md.");
  }
  for (const file of areas) {
    if (index && !index.includes(`(${file})`)) add(file, 1, "specification/index", `Index does not link to ${file}.`);
    const lines = parseLines(files.get(file)!).map(line => line.fence || line.comment ? "" : line.text);
    for (let i = 0; i < lines.length; i++) {
      const match = /^## (PS-\d{3,}) (\S.*)$/.exec(lines[i]);
      if (!match) {
        if (/^## PS-/.test(lines[i])) add(file, i + 1, "specification/requirement", "Invalid requirement heading.");
        continue;
      }
      const id = match[1];
      let end = i + 1;
      while (end < lines.length && !/^## /.test(lines[end])) end++;
      const block = lines.slice(i + 1, end);
      const field = (name: string) => block.filter((line) => line.startsWith(`- ${name}:`)).map((line) => line.slice(name.length + 3).trim());
      const status = field("Status");
      const requirement = field("Requirement");
      const replacement = field("Replaced by");
      if (status.length !== 1 || !/^(agreed|proposed|deferred|excluded|superseded)$/.test(status[0] ?? "") ||
          requirement.length !== 1 || !requirement[0] ||
          (status[0] === "superseded" && (replacement.length !== 1 || !/^PS-\d{3,}$/.test(replacement[0])))) {
        add(file, i + 1, "specification/requirement", `Invalid fields for ${id}.`);
      }
      if (ids.has(id)) add(file, i + 1, "specification/id-unique", `Duplicate ${id}.`);
      else ids.set(id, { file, line: i + 1, replacement: status[0] === "superseded" ? replacement[0] : undefined });
    }
  }
  if (index) for (const match of index.matchAll(/\]\((specification\/[^)]+\.md)\)/g)) {
    if (!files.has(match[1])) add("SPECIFICATION.md", 1, "specification/index", `Missing linked file ${match[1]}.`);
  }
  for (const [id, entry] of ids) {
    const visited = new Set([id]);
    let next = entry.replacement;
    while (next) {
      if (!ids.has(next) || visited.has(next)) {
        add(entry.file, entry.line, "specification/requirement", `Invalid supersession chain for ${id}: ${next}.`);
        break;
      }
      visited.add(next);
      next = ids.get(next)!.replacement;
    }
  }
  const checkpoint = files.get("specification/DISCOVERY.md");
  if (checkpoint !== undefined) {
    const fields = ["Status", "Session", "Area", "Open question", "Next action"];
    const values = fields.map((name) => checkpoint.split(/\r?\n/).filter((line) => line.startsWith(`- ${name}:`)).map((line) => line.slice(name.length + 3).trim()));
    if (values.some((value) => value.length !== 1 || !value[0]) ||
        !/^(active|paused|complete)$/.test(values[0][0] ?? "") ||
        (values[2][0] !== "none" && !areas.includes(values[2][0]))) {
      add("specification/DISCOVERY.md", 1, "specification/checkpoint", "Invalid checkpoint fields or area.");
    }
  }
  return issues;
}
