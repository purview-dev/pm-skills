// The managed section's size cap and the headings it must keep (ADR-022).
// Dependency-free; used by validate.ts.

/** The most characters the managed section may hold, start marker to end marker, with LF line endings. */
export const SECTION_LIMIT = 15_000;

const SECTION = "AGENTS-section.md";
const START = "<!-- pm-skills:start";
const END = "<!-- pm-skills:end -->";
const KEPT = ["## Rule files", "## Read before deciding (mandatory)", "## Non-interruption rules (mandatory)"];

/** Errors when the section is over the limit or lacks a heading it must keep. */
export function sectionBudgetErrors(section: string): string[] {
  const text = section.replace(/\r\n/g, "\n");
  const start = text.indexOf(START);
  const end = text.indexOf(END);
  const body = start >= 0 && end >= start ? text.slice(start, end + END.length) : text;
  const errors: string[] = [];
  if (body.length > SECTION_LIMIT) {
    errors.push(`${SECTION}: ${body.length} characters, over the 15,000 limit (ADR-022)`);
  }
  const lines = new Set(body.split("\n").map((line) => line.trimEnd()));
  for (const heading of KEPT) if (!lines.has(heading)) errors.push(`${SECTION}: missing ${heading}`);
  return errors;
}
