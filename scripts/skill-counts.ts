// pm-setup states the size of its inventory on two lines: the plan's "- Skills: <n> of 26 installed" and
// the output's "- Skills: <26 of 26 installed". The inventory names every shipped skill except pm-setup
// itself, so each number must equal the shipped skills minus pm-setup. Each line is matched by its own
// wording, so rewording either one fails instead of switching its check off. The plan line's one number
// is the total; the output line's first number is the installed count and its second the total, and
// each message names which of the two it is about.
const countLines = [
  { label: "- Skills: <n> of <N> installed", pattern: /^- Skills: <n> of (\d+) installed/, roles: ["total"] },
  {
    label: "- Skills: <<N> of <N> installed",
    pattern: /^- Skills: <(\d+) of (\d+) installed/,
    roles: ["installed", "total"],
  },
];

export function skillCountDrift(file: string, text: string, expected: number): string[] {
  const lines = text.split("\n");
  const errors: string[] = [];
  for (const { label, pattern, roles } of countLines) {
    const index = lines.findIndex((line) => pattern.test(line));
    if (index === -1) {
      errors.push(`${file}: no "${label}" line found`);
      continue;
    }
    pattern.exec(lines[index])!.slice(1).forEach((count, i) => {
      if (Number(count) !== expected) {
        errors.push(`${file}:${index + 1}: skill count ${count} (${roles[i]}), expected ${expected}`);
      }
    });
  }
  return errors;
}
