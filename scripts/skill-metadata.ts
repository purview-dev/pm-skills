export function isInternalSkill(content: string): boolean {
  const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(content)?.[1] ?? "";
  return /(^|\n)\s*internal:\s*true\s*($|\n)/.test(frontmatter);
}
