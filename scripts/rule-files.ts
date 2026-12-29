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
/** A term as a pattern; its words may be split by any whitespace, as when a line wraps. */
const pat = (term: string) => escape(term).replace(/ /g, "\\s+");
/** A whole term: not part of a longer word, and not a staying `<Term> IDs`. */
const termRe = (term: string, flags = "g") => new RegExp(`(?<![\\w-])${pat(term)}(?![\\w-])(?!\\s+IDs\\b)`, flags);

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
  const p = piece.replace(/\s+/g, " ").trim().replace(/^and /, "").replace(/\*\*/g, "");
  return p === term || (p.startsWith(`${term} `) && !p.startsWith(`${term} IDs`));
};

function oldCitations(line: string, n: number, terms: [string, string][]): Hit[] {
  const hits: Hit[] = [];
  for (const group of line.matchAll(/\(([^()]*)\)/g)) {
    const body = group[1]!;
    const after = /(?:rules|Shared\s+definitions):\s*(.*)$/.exec(body)?.[1];
    for (const [term, file] of terms) {
      if (body.includes(`references/${file}`)) continue;
      const cited =
        (after !== undefined && after.split(/[,;]|\s+and\s+/).some((piece) => pieceNames(piece, term))) ||
        new RegExp(`^\\s*(?:\\*\\*)?${pat(term)}(?:\\*\\*)?,\\s*(?:step|rule)\\b`).test(body) ||
        new RegExp(`^\\s*see\\s+(?:\\*\\*)?${pat(term)}(?:\\*\\*)?\\s*$`).test(body);
      if (cited) hits.push({ line: n, col: group.index!, term, file });
    }
    // Once Shared definitions itself moves (ADR-022), every `(Shared definitions: ...)`
    // and bare `(Shared definitions)` citation points at the old place.
    const shared = terms.find(([term]) => term === "Shared definitions");
    if (shared && /^\s*Shared\s+definitions\b/.test(body) && !body.includes(`references/${shared[1]}`)) {
      hits.push({ line: n, col: group.index!, term: shared[0], file: shared[1] });
    }
  }
  // A moved term earlier in the sentence that points at Shared definitions:
  // `**Inbox file** format from Shared definitions`, `a brief (Shared definitions)`.
  for (const shared of line.matchAll(/Shared\s+definitions(?!\s*:\s*[A-Z*])/g)) {
    const start = Math.max(line.lastIndexOf(". ", shared.index), line.lastIndexOf(": ", shared.index)) + 1;
    let sentence = line.slice(start, shared.index);
    const near = line.slice(start, shared.index + 120);
    for (const [term, file] of terms) {
      for (const m of sentence.matchAll(termRe(term, "gi"))) {
        if (!near.includes(`references/${file}`)) hits.push({ line: n, col: start + m.index!, term, file });
      }
      sentence = sentence.replace(termRe(term, "gi"), (s) => " ".repeat(s.length));
    }
  }
  return hits;
}

/** The Follow-the paragraph's moved terms, when the paragraph does not name their file. */
function followTerms(text: string, terms: [string, string][]): Hit[] {
  const hits: Hit[] = [];
  let masked = text;
  for (const [term, file] of terms) {
    for (const m of masked.matchAll(termRe(term))) {
      if (!text.includes(`references/${file}`)) hits.push({ line: 0, col: m.index!, term, file });
    }
    masked = masked.replace(termRe(term), (s) => " ".repeat(s.length));
  }
  return hits;
}

/**
 * Old citations and Follow-the terms, found in each paragraph joined into one
 * line, so a citation wrapped across a line break is still found. A hit's
 * line is the line its match starts on.
 */
function paragraphHits(lines: string[], terms: [string, string][]): Hit[] {
  const hits: Hit[] = [];
  let n = 0;
  while (n < lines.length) {
    if (!lines[n]!.trim()) {
      n++;
      continue;
    }
    const first = n;
    // A table row is its own paragraph: a row never wraps, and joining rows
    // would read one row's terms as a sentence ending in the next row's.
    if (/^\s*\|/.test(lines[n]!)) n++;
    else while (n < lines.length && lines[n]!.trim() && !/^\s*\|/.test(lines[n]!)) n++;
    const starts: number[] = [];
    let offset = 0;
    for (let i = first; i < n; i++) {
      starts.push(offset);
      offset += lines[i]!.length + 1;
    }
    const joined = lines.slice(first, n).join(" ");
    const found = oldCitations(joined, 0, terms);
    if (/^\s*Follow the\b/.test(lines[first]!)) found.push(...followTerms(joined, terms));
    for (const h of found) {
      let i = starts.length - 1;
      while (starts[i]! > h.col) i--;
      hits.push({ ...h, line: first + i + 1 });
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
    const inSetup = /^skills\/pm-setup\/(?:SKILL\.md|references\/[\w.-]+\.md)$/.test(path.replace(/\\/g, "/"));
    lines.forEach((line, i) => {
      for (const m of line.matchAll(/(<pm-setup skill>\/)?references\/([\w.-]+\.md)/g)) {
        if ((m[1] || inSetup) && !existing.has(m[2]!)) {
          errors.push(`${path}:${i + 1}: cites references/${m[2]}, which is missing`);
        }
      }
    });
    const seen = new Set<string>();
    // A pm-setup reference file citing a term it holds cites itself, not the old place.
    const own = inSetup ? /references\/([\w.-]+\.md)$/.exec(path.replace(/\\/g, "/"))?.[1] : undefined;
    paragraphHits(lines, terms)
      .filter((h) => h.file !== own)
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
