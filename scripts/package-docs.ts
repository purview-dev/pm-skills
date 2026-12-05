// Keeps the consumer docs' @purview-dev/pm-docs-site dependency on the `latest`
// tag, so a copied example follows new releases instead of naming a version
// that ages. Used by scripts/validate.ts.

const SPEC = /"@purview-dev\/pm-docs-site":\s*"([^"]+)"/g;

/** Every `"@purview-dev/pm-docs-site": "<spec>"` value in `markdown`. */
export function dependencySpecs(markdown: string): string[] {
  return [...markdown.matchAll(SPEC)].map((match) => match[1]!);
}

/** One message per spec in `markdown` that is not `latest`, or one when there is none. */
export function specDrift(file: string, markdown: string): string[] {
  const specs = dependencySpecs(markdown);

  if (specs.length === 0) return [`${file}: no "@purview-dev/pm-docs-site": "latest" example`];

  return specs
    .filter((spec) => spec !== "latest")
    .map((spec) => `${file}: depends on @purview-dev/pm-docs-site "${spec}"; the policy is "latest"`);
}
