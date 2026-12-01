// The part of AGENTS.md above the managed section loads in every session, so it
// stays a short index of docs/wiki/contributing/ (ADR-021). Characters are
// counted with LF line endings, so a Windows checkout counts as CI does
// (ADR-008 Context cost is estimated as characters / 4).

export const AGENTS_TOP_LIMIT = 3000;

const MARKER = "<!-- pm-skills:start";
const LINK = /\]\(([^)\s]+)\)/g;

/** The text before the managed section's start marker, with LF line endings; null without a marker. */
export function agentsTop(agents: string): string | null {
  const text = agents.replace(/\r\n/g, "\n");
  const end = text.indexOf(MARKER);
  return end < 0 ? null : text.slice(0, end);
}

/** Relative link targets in `top`, as repository paths without anchors. */
function linkTargets(top: string): string[] {
  return [...top.matchAll(LINK)]
    .map((m) => m[1]!)
    .filter((target) => !/^[a-z][a-z0-9+.-]*:/i.test(target) && !target.startsWith("#"))
    .map((target) => target.replace(/#.*$/, "").replace(/^\.\//, ""));
}

/**
 * Errors for the AGENTS.md top part: over the limit, a link to a missing file,
 * or a `required` page the index does not link.
 */
export function agentsTopErrors(agents: string, exists: (repoPath: string) => boolean, required: string[]): string[] {
  const top = agentsTop(agents);
  if (top === null) return ["AGENTS.md: no pm-skills start marker"];
  const errors: string[] = [];
  if (top.length > AGENTS_TOP_LIMIT) {
    const n = (v: number) => v.toLocaleString("en-US");
    errors.push(`AGENTS.md: the part above the managed section is ${n(top.length)} characters (limit ${n(AGENTS_TOP_LIMIT)})`);
  }
  const targets = linkTargets(top);
  for (const target of new Set(targets)) if (!exists(target)) errors.push(`AGENTS.md: links to missing ${target}`);
  for (const page of required) if (!targets.includes(page)) errors.push(`AGENTS.md: the index does not link ${page}`);
  return errors;
}
