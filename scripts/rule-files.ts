// The managed section's `## Rule files` index and the citations of the rules
// it moved to `skills/pm-setup/references/` (ADR-020). Dependency-free; used
// by validate.ts.

export interface RuleFileInput {
  path: string;
  text: string;
}

const SECTION = "AGENTS-section.md";
const norm = (text: string) => text.replace(/\r\n/g, "\n");
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A whole term: not part of a longer word, and not a staying `<Term> IDs`. */
const termRe = (term: string) => new RegExp(`(?<![\\w-])${escape(term)}(?![\\w-])(?!\\s+IDs\\b)`, "g");

/** Term to file name, from the `## Rule files` table; null when the heading is missing. */
export function parseRuleFiles(section: string): Map<string, string> | null {
  const lines = norm(section).split("\n");
  const start = lines.findIndex((l) => /^## Rule files\s*$/.test(l));
  if (start < 0) return null;
  const map = new Map<string, string>();
  for (let n = start + 1; n < lines.length && !/^## /.test(lines[n]!); n++) {
    const row = /^\|\s*`([\w.-]+\.md)`\s*\|\s*(.+?)\s*\|\s*$/.exec(lines[n]!);
    if (!row) continue;
    for (const term of row[2]!.split(",")) if (term.trim()) map.set(term.trim(), row[1]!);
  }
  return map;
}

interface Hit {
  line: number;
  col: number;
  term: string;
  file: string;
}

/** Whether one comma-separated piece of a citation names the term. */
const pieceNames = (piece: string, term: string) => {
  const p = piece.trim().replace(/^and\s+/, "").replace(/\*\*/g, "");
  return p === term || (p.startsWith(`${term} `) && !p.startsWith(`${term} IDs`));
};

function oldCitations(line: string, n: number, terms: [string, string][]): Hit[] {
  const hits: Hit[] = [];
  for (const group of line.matchAll(/\(([^()]*)\)/g)) {
    const body = group[1]!;
    const after = /(?:rules|Shared definitions):\s*(.*)$/.exec(body)?.[1];
    for (const [term, file] of terms) {
      if (body.includes(`references/${file}`)) continue;
      const cited =
        (after !== undefined && after.split(/[,;]/).some((piece) => pieceNames(piece, term))) ||
        new RegExp(`^\\s*(?:\\*\\*)?${escape(term)}(?:\\*\\*)?,\\s*(?:step|rule)\\b`).test(body);
      if (cited) hits.push({ line: n, col: group.index!, term, file });
    }
  }
  for (const [term, file] of terms) {
    const bold = new RegExp(`\\*\\*${escape(term)}\\*\\*\\s*\\(Shared definitions`).exec(line);
    if (bold && !line.includes(`references/${file}`)) hits.push({ line: n, col: bold.index, term, file });
  }
  return hits;
}

function followParagraphs(lines: string[], terms: [string, string][]): Hit[] {
  const hits: Hit[] = [];
  let n = 0;
  while (n < lines.length) {
    if (!lines[n]!.trim()) {
      n++;
      continue;
    }
    const first = n;
    while (n < lines.length && lines[n]!.trim()) n++;
    if (!/^\s*Follow the\b/.test(lines[first]!)) continue;
    const para = lines.slice(first, n).join("\n");
    for (let i = first; i < n; i++) {
      let text = lines[i]!;
      for (const [term, file] of terms) {
        for (const m of text.matchAll(termRe(term))) {
          if (!para.includes(`references/${file}`)) hits.push({ line: i + 1, col: m.index!, term, file });
        }
        text = text.replace(termRe(term), (s) => " ".repeat(s.length));
      }
    }
  }
  return hits;
}

/** Every error in the index, the cited reference files, and the citations of moved terms. */
export function ruleFileErrors(section: string, files: RuleFileInput[], existing: Set<string>): string[] {
  const map = parseRuleFiles(section);
  if (!map) return [`${SECTION}: missing ## Rule files index`];
  const errors: string[] = [];
  for (const file of new Set(map.values())) {
    if (!existing.has(file)) errors.push(`${SECTION}: Rule files lists ${file}, which is missing`);
  }
  const terms = [...map].sort((a, b) => b[0].length - a[0].length);

  for (const { path, text } of files) {
    const lines = norm(text).split("\n");
    const inSetup = path.replace(/\\/g, "/").startsWith("skills/pm-setup/");
    lines.forEach((line, i) => {
      for (const m of line.matchAll(/(<pm-setup skill>\/)?references\/([\w.-]+\.md)/g)) {
        if ((m[1] || inSetup) && !existing.has(m[2]!)) {
          errors.push(`${path}:${i + 1}: cites references/${m[2]}, which is missing`);
        }
      }
    });
    const hits = [...lines.flatMap((line, i) => oldCitations(line, i + 1, terms)), ...followParagraphs(lines, terms)];
    const seen = new Set<string>();
    hits
      .sort((a, b) => a.line - b.line || a.col - b.col)
      .forEach((h) => {
        const key = `${h.line}:${h.term}`;
        if (seen.has(key)) return;
        seen.add(key);
        errors.push(`${path}:${h.line}: ${h.term} moved to references/${h.file}; cite it there`);
      });
  }

  norm(section)
    .split("\n")
    .forEach((line, i) => {
      if (/^Version \d+\b/.test(line)) {
        errors.push(`${SECTION}:${i + 1}: ${line} belongs in references/upgrade.md`);
        return;
      }
      const heading = /^#{2,3} (.+?)(?: \(mandatory\))?\s*$/.exec(line);
      const file = heading ? map.get(heading[1]!) : undefined;
      if (file) errors.push(`${SECTION}:${i + 1}: ${line} belongs in references/${file}`);
    });
  return errors;
}
