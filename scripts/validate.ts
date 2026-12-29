import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { SCHEMA_VERSION as EXPORTER_SCHEMA_VERSION } from "../skills/pm-docs/references/pm-export/scripts/planning.ts";
import { formatErrors, validate as validateSchema } from "../skills/pm-docs/references/pm-export/scripts/schema.ts";
import { agentsTopErrors } from "./agents-top.ts";
import { specDrift } from "./package-docs.ts";
import { ruleFileErrors } from "./rule-files.ts";
import { sectionBudgetErrors } from "./section-budget.ts";
import { compare as compareVersions, isPrerelease, parse as parseVersion } from "./semver.ts";
import { handoffContractErrors } from "./handoff-contract.ts";
import { skillCountDrift } from "./skill-counts.ts";
import { inspectInstallation } from "../skills/pm-setup/scripts/install.ts";
import { aliases, capabilities, capabilityPath } from "../skills/pm-setup/scripts/capabilities.ts";

const root = join(import.meta.dir,"..");
const skillsDir = join(root, "skills");
const errors: string[] = [];
const fail = (msg: string) => errors.push(msg);
const read = (...p: string[]) => readFileSync(p[0] === "skills" && p.length > 2
  ? capabilityPath(skillsDir, p[1]!, ...p.slice(2)) : join(root, ...p), "utf8");

const authored = readdirSync(skillsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

// Two kinds of skill live in skills/, the only folder the skills CLI discovers, and the frontmatter is
// what separates them. A skill this repository ships to consumers is listed in every consumer table; a
// repo-local one — guidance for working in *this* repository — sets metadata.internal: true, which
// hides it from the skills CLI, and is exempt from those tables.
function frontmatter(name: string): string {
  return /^---\r?\n([\s\S]*?)\r?\n---/.exec(read("skills", name, "SKILL.md"))?.[1] ?? "";
}

const isInternal = (name: string) => /(^|\n)\s*internal:\s*true\s*($|\n)/.test(frontmatter(name));
const repo = authored.filter(isInternal);
const shipped = authored.filter((name) => !isInternal(name));

const readme = read("README.md");
const section = read("skills", "pm-setup", "references", "AGENTS-section.md");
const setup = read("skills", "pm-setup", "SKILL.md") + "\n" + read("skills", "pm-setup", "references", "procedure.md");
const help = read("skills", "pm-help", "SKILL.md") + "\n" + read("skills", "pm-help", "references", "procedure.md");

function checkFrontmatter(dir: string, name: string): string | null {
  const file = join(dir, name, "SKILL.md");
  if (!existsSync(join(root, file))) {
    fail(`${file}: missing`);
    return null;
  }
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(read(file))?.[1] ?? "";
  const fmName = /^name:\s*(.+)$/m.exec(fm)?.[1].trim();
  const desc = /^description:\s*(.+)$/m.exec(fm)?.[1].trim();
  if (fmName !== name) fail(`${file}: frontmatter name "${fmName}" != folder "${name}"`);
  if (!desc) fail(`${file}: description missing`);
  else if (desc.length > 1024) fail(`${file}: description exceeds 1024 characters`);
  // A plain YAML scalar cannot contain ": ", which the skills CLI's YAML parser
  // rejects as a nested mapping (pm-docs-site once failed discovery this way).
  else if (!/^["']/.test(desc) && desc.includes(": ")) {
    fail(`${file}: description contains ": "; quote it or drop the colon so YAML parses`);
  }
  return fm;
}

for (const name of shipped) {
  if (checkFrontmatter("skills", name) === null) continue;
  const outcomes = read("skills", name, "SKILL.md").match(/^\*\*Outcome:\*\*\s+\S.+$/gm) ?? [];
  if (outcomes.length !== 1) fail(`skills/${name}/SKILL.md: expected one observable Outcome contract`);
  if (!readme.includes(`skills/${name}/SKILL.md`)) fail(`README.md: ${name} not linked in skills table`);
  if (!section.includes(`| \`${name}\` |`)) fail(`AGENTS-section.md: ${name} not in skills table`);
  if (name !== "pm-setup" && !setup.includes(`\`${name}\``)) fail(`pm-setup/SKILL.md: ${name} not in inventory`);
  if (!help.includes(`| \`${name}\` |`)) fail(`pm-help/SKILL.md: ${name} not in skill guide`);
}
for (const message of skillCountDrift("pm-setup/SKILL.md", setup, shipped.length)) {
  fail(message);
}

// Check all shipped skill instructions and their references, not a hand-picked
// list of legacy output templates. State templates are intentionally excluded.
const instructionFiles = [ ...shipped.flatMap(name => {
  const dir = join(skillsDir,name,"references");
  return [`skills/${name}/SKILL.md`, ...(existsSync(dir) ?
    (readdirSync(dir,{recursive:true}) as string[]).filter(p=>p.endsWith(".md") && !/(?:^|[\\/])(?:templates|__fixtures__)[\\/]/.test(p))
      .map(p=>`skills/${name}/references/${p}`) : [])];
}) ];
for (const message of handoffContractErrors(instructionFiles.map(path=>({path,text:read(path)})))) fail(message);

// Every way back into design passes the ADR instruction (R-039).
for (const name of ["pm-next", "pm-checkpoint", "pm-revise", "pm-rejoin", "pm-resume"]) {
  if (!read("skills", name, "SKILL.md").includes("**Every design handoff**")) {
    fail(`skills/${name}/SKILL.md: a design re-entry does not cite **Every design handoff**`);
  }
}

// Every way into plan passes the principles and ADRs (R-036).
for (const name of ["pm-next", "pm-checkpoint", "pm-revise", "pm-rejoin", "pm-resume"]) {
  if (!read("skills", name, "SKILL.md").includes("**Every plan handoff**")) {
    fail(`skills/${name}/SKILL.md: a plan re-entry does not cite **Every plan handoff**`);
  }
}
if (!read("skills", "pm-setup", "references", "rules.md").includes("- **Every plan handoff**")) {
  fail("rules.md: missing **Every plan handoff**");
}

// done checks the item's changed files against the principles before writing the completion record (R-036).
// The close detail lives in the skill's done reference, under the single-file
// read budget, so both files are the contract.
const checkpoint = `${read("skills", "pm-session","references","pm-checkpoint","operation.md")}\n${read("skills", "pm-session","references","pm-checkpoint", "references", "done.md")}`;
if (!checkpoint.includes("**Principles check**") || !checkpoint.includes("--diff-filter=d")) {
  fail("skills/pm-session/references/pm-checkpoint/operation.md: done has no **Principles check**");
}

// A Purview package accepted through pm-purview is recorded in ENGINEERING.md when its item closes (R-036, ADR-014).
if (!read("skills", "pm-help","references","pm-purview","operation.md").includes("Purview package: <PackageId>.")) {
  fail("skills/pm-help/references/pm-purview/operation.md: accepted item's Note has no Purview package marker");
}
if (!checkpoint.includes("**Record the Purview package**")) {
  fail("skills/pm-session/references/pm-checkpoint/operation.md: done has no **Record the Purview package** sub-step");
}

// pm-setup checks for an outside ADR folder before pm-init too (R-057), and shows the result in the plan,
// so an already current install that stops after the plan still prints it (R-059).
const setupSkill = setup;
if (!setupSkill.includes("import available after initialization") || !setupSkill.includes("**Outside ADR folder (read-only).**")) {
  fail("skills/pm-setup/SKILL.md: the outside ADR check does not run before pm-init");
}
const setupPlan = setupSkill.split("## pm-setup plan")[1]?.split("```")[0] ?? "";
if (!setupPlan.includes("- Note: <Existing ADRs in <folder>")) {
  fail("skills/pm-setup/SKILL.md: the plan has no outside ADR Note line");
}
// The output Note carries both the outside ADR result and Step 5, item 6's .gitattributes review (R-059).
const setupOutputNote = (setupSkill.split("## pm-setup done")[1]?.split("```")[0] ?? "")
  .split("\n")
  .find((line) => line.startsWith("- Note:")) ?? "";
if (!setupOutputNote.includes("Existing ADRs in <folder>") || !setupOutputNote.includes(".gitattributes changed: review its migration diff")) {
  fail("skills/pm-setup/SKILL.md: the output Note lacks the outside ADR result or the .gitattributes review");
}

for (const name of repo) {
  const fm = checkFrontmatter("skills", name);
  if (fm === null) continue;
  if (!/(^|\n)\s*internal:\s*true\s*($|\n)/.test(fm)) {
    fail(`skills/${name}/SKILL.md: a repo-local skill must set metadata.internal: true`);
  }
}

const starts = section.match(/<!-- pm-skills:start version=\d+ -->/g) ?? [];
const ends = section.match(/<!-- pm-skills:end -->/g) ?? [];
if (starts.length !== 1) fail("AGENTS-section.md: need exactly one start marker with version=N");
if (ends.length !== 1) fail("AGENTS-section.md: need exactly one end marker");
// The section loads in every session: 15,000 characters at most, keeping the rules every session needs (ADR-022).
for (const message of sectionBudgetErrors(section)) fail(message);
// R-047 final review: the diagnose stop gate covers the renumbered pm-init check; rule 4's
// exception does not swallow every named skill; quick reads apply only during a workflow;
// the background capture handoff names its file.
if (!help.includes("among 1 to 5")) fail("skills/pm-help/SKILL.md: the diagnose stop gate does not cover check 5");
if (/other than one\s+rule 2 or 3 allows/.test(section)) fail("AGENTS-section.md: rule 4's exception names every skill rule 2 allows");
for (const name of ["pm-adr", "pm-checkpoint"]) {
  if (!read("skills", name, "SKILL.md").includes("During an active workflow, in")) {
    fail(`skills/${name}/SKILL.md: the named-sections read is not limited to an active workflow`);
  }
}
if (!/read only `## Shared definitions` of\s+`<pm-setup skill>\/references\/rules\.md`/.test(read("skills", "pm-setup", "references", "rules.md"))) {
  fail("rules.md: the background capture handoff does not name rules.md");
}// pm-help diagnose reports a reference file the Rule files index names but the install lacks (R-047).
if (!help.includes("Reference file missing: <file>")) fail("skills/pm-help/SKILL.md: diagnose has no missing reference file check");

// The template records the skills version, so keep it equal to the reference.
const sectionVersion = /<!-- pm-skills:start version=(\d+) -->/.exec(section)?.[1];
// The upgrade check reads this one small file instead of the whole section, so
// it is the version every `pm-*` session can afford to load (R-047).
const versionFile = read("skills", "pm-setup", "version.txt").trim();
const installCheck = inspectInstallation(root, undefined, join(root,".no-home"));
if (!installCheck.ready) fail(`Installation manifest mismatch: ${[...installCheck.missing,...installCheck.stale].join(", ")}; run bun scripts/install-manifest.ts`);
if (sectionVersion && versionFile !== sectionVersion) {
  fail(`skills/pm-setup/version.txt: ${versionFile || "empty"} != AGENTS-section version ${sectionVersion}`);
}
const configTemplate = read("skills", "pm-setup","references","pm-init", "templates", "config.md");
const templateVersion = /^- Rules version: (\d+)$/m.exec(configTemplate)?.[1];
if (sectionVersion && templateVersion !== sectionVersion) {
  fail(
    `templates/config.md: Rules version ${templateVersion} != AGENTS-section version ${sectionVersion}`,
  );
}

// The release is the rules/skills version: package.json is <N>.<minor>.<patch>
// with N the marker version, so a release and the rules it ships never differ.
const pkgVersion = JSON.parse(read("package.json")).version as string;
const pkgParsed = parseVersion(pkgVersion);
const pkgMajor = pkgParsed ? String(pkgParsed.major) : undefined;
if (!pkgMajor) fail(`package.json: version "${pkgVersion}" is not SemVer (MAJOR.MINOR.PATCH)`);
else if (isPrerelease(pkgParsed!)) fail(`package.json: version "${pkgVersion}" is a prerelease; prereleases are not used`);
else if (sectionVersion && pkgMajor !== sectionVersion) {
  fail(`package.json: version ${pkgVersion} major != rules version ${sectionVersion} (run just bump major)`);
}

// This repository dogfoods its own release: its PM state must record the rules
// it ships, which pm-setup writes when it installs them.
if (existsSync(join(root, "planning", "config.md"))) {
  const ownVersion = /^- Rules version: (\d+)$/m.exec(read("planning", "config.md"))?.[1];
  if (sectionVersion && ownVersion !== sectionVersion) {
    fail(`planning/config.md: Rules version ${ownVersion ?? "missing"} != AGENTS-section version ${sectionVersion} (run pm-setup)`);
  }
}

const templates = join(skillsDir, "pm-setup","references","pm-init", "templates");
const initText = read("skills", "pm-setup","references","pm-init","operation.md");
for (const m of initText.matchAll(/^\| `([^`]+\.md)` \| `<PM root>\/[^`]+` \|$/gm)) {
  if (!existsSync(join(templates, m[1]))) fail(`pm-init: template ${m[1]} missing`);
}
for (const f of readdirSync(templates)) {
  const text = readFileSync(join(templates, f), "utf8");
  for (const p of text.matchAll(/\{\{(\w+)\}\}/g)) {
    if (p[1] !== "PM_ROOT") fail(`templates/${f}: unknown placeholder {{${p[1]}}}`);
  }
}

for (const name of shipped) {
  if (name === "pm-setup") continue;
  const text = read("skills", name, "SKILL.md");
  if (/(^|[^\w.-])pm\/[A-Za-z]/.test(text.replace(/`pm-[a-z]+`/g, ""))) fail(`skills/${name}/SKILL.md: literal pm/ path`);
}

// The export schema is the contract for `<PM root>/planning.json`, so it must
// parse, pin the version the skill documents, and still describe the shipped
// example: same top-level keys, same required set.
const exportReferences = join(skillsDir, "pm-docs","references","pm-export", "references");
const schemaPath = join(exportReferences, "planning.schema.json");
const examplePath = join(exportReferences, "planning.example.json");
if (!existsSync(schemaPath)) fail("skills/pm-docs/references/pm-export/references/planning.schema.json: missing");
else if (!existsSync(examplePath)) fail("skills/pm-docs/references/pm-export/references/planning.example.json: missing");
else {
  let schema: any = null;
  let example: any = null;
  try {
    schema = JSON.parse(readFileSync(schemaPath, "utf8"));
  } catch (error) {
    fail(`planning.schema.json: invalid JSON (${(error as Error).message})`);
  }
  try {
    example = JSON.parse(readFileSync(examplePath, "utf8"));
  } catch (error) {
    fail(`planning.example.json: invalid JSON (${(error as Error).message})`);
  }
  if (schema && example) {
    if (!String(schema.$schema ?? "").includes("2020-12")) {
      fail("planning.schema.json: must declare JSON Schema draft 2020-12");
    }
    if (schema.additionalProperties !== false) {
      fail("planning.schema.json: the top level must set additionalProperties: false");
    }
    const schemaVersion = schema.properties?.schemaVersion?.const;
    if (schemaVersion !== 7) fail(`planning.schema.json: schemaVersion const must be 7 (got ${schemaVersion})`);
    // Every definition is used, and every reference resolves.
    const refs = new Set<string>();
    const collectRefs = (node: unknown): void => {
      if (Array.isArray(node)) node.forEach(collectRefs);
      else if (node && typeof node === "object") {
        for (const [key, value] of Object.entries(node)) {
          if (key === "$ref" && typeof value === "string") refs.add(value);
          else collectRefs(value);
        }
      }
    };
    collectRefs(schema);
    const defs = Object.keys(schema.$defs ?? {});
    for (const name of defs) {
      if (!refs.has(`#/$defs/${name}`)) fail(`planning.schema.json: $defs/${name} is never referenced`);
    }
    for (const ref of refs) {
      const name = ref.startsWith("#/$defs/") ? ref.slice("#/$defs/".length) : null;
      if (name !== null && !defs.includes(name)) fail(`planning.schema.json: $ref ${ref} has no definition`);
    }
    if (example.schemaVersion !== schemaVersion) {
      fail("planning.example.json: schemaVersion differs from the schema");
    }
    if (example.$schema !== "./planning.schema.json") {
      fail('planning.example.json: $schema must be "./planning.schema.json"');
    }
    const required = [...(schema.required ?? [])].sort().join(",");
    const present = Object.keys(example).sort().join(",");
    if (required !== present) {
      fail(`planning.example.json: top-level keys do not match the schema required list (${present} != ${required})`);
    }
    const documented = `| \`schemaVersion\` | constant | \`${schemaVersion}\``;
    if (!read("skills", "pm-docs","references","pm-export","operation.md").includes(documented)) {
      fail(`skills/pm-docs/references/pm-export/operation.md: does not document schemaVersion ${schemaVersion}`);
    }
    // The exporter writes the schema's version, and the example is a document it accepts.
    if (EXPORTER_SCHEMA_VERSION !== schemaVersion) {
      fail(`skills/pm-docs/references/pm-export/scripts/planning.ts: SCHEMA_VERSION ${EXPORTER_SCHEMA_VERSION} != planning.schema.json ${schemaVersion}`);
    }
    try {
      for (const line of formatErrors(validateSchema(example, schema))) fail(`planning.example.json: ${line}`);
    } catch (error) {
      fail(`planning.schema.json: ${(error as Error).message}`);
    }
    checkDocsSite(schemaVersion, required, schema);
  }
}

// Docs sites read the export through the pm-docs-site package, so the package
// must read the schema's version: a schema bump without a package change would
// ship a site that fails its build on every consumer's next export.
function checkDocsSite(schemaVersion: number, required: string, schema: Record<string, any>) {
  const pkg = join("packages", "pm-docs-site");
  const supportedText = /Object\.freeze\(\[([\d, ]+)\]\)/.exec(read(pkg, "lib", "schema-version.ts"))?.[1] ?? "";
  const supported = supportedText.split(",").map((v) => v.trim()).filter(Boolean).map(Number);
  if (!supported.includes(schemaVersion)) {
    fail(`pm-docs-site package: SUPPORTED_SCHEMA_VERSIONS lacks schemaVersion ${schemaVersion}`);
  }
  if (!read("skills", "pm-docs","references","pm-docs-site","operation.md").includes(`This skill reads schemaVersion ${schemaVersion}.`)) {
    fail(`skills/pm-docs/references/pm-docs-site/operation.md: does not document schemaVersion ${schemaVersion}`);
  }
  // The package's views and the export schema are stated in more than one place
  // (Conventions: a package surface change changes every place that states it),
  // so each statement is checked against the package itself.
  checkDocsSiteStatements(supported);
  let fixture: any = null;
  try {
    fixture = JSON.parse(read(pkg, "test", "fixtures", "planning.json"));
  } catch (error) {
    fail(`pm-docs-site fixture: invalid JSON (${(error as Error).message})`);
  }
  if (fixture) {
    if (fixture.schemaVersion !== schemaVersion) fail("pm-docs-site fixture: schemaVersion differs from the schema");
    const present = Object.keys(fixture).sort().join(",");
    if (present !== required) fail(`pm-docs-site fixture: top-level keys do not match the schema required list`);
    // The package's tests read this fixture as an export, so it must be one pm-export could write.
    for (const line of formatErrors(validateSchema(fixture, schema))) fail(`pm-docs-site fixture: ${line}`);
  }
}

// The package's views are stated by the package, the skill, its spec, and the
// consumer guide; the export schema it reads is stated by the guide and the
// package README. Every statement is checked against the package, so a view or
// schema change cannot leave a stale page behind (Conventions).
function checkDocsSiteStatements(supported: number[]) {
  const options = read("packages", "pm-docs-site", "lib", "options.ts");
  const list = /export const VIEW_NAMES[^=]*=\s*\[([^\]]*)\]/.exec(options)?.[1];
  const names = (list ?? "")
    .split(",")
    .map((name) => name.trim().replace(/^['"]|['"]$/g, ""))
    .filter(Boolean);

  if (names.length === 0) fail("pm-docs-site package: VIEW_NAMES not found in lib/options.ts");
  else {
    const stated = names.map((name) => `\`${name}\``).join(", ");
    for (const file of [
      "skills/pm-docs/references/pm-docs-site/operation.md",
      "skills/pm-docs/references/pm-docs-site/references/spec.md",
      "docs/wiki/guide/Docs-Site-Package.md",
    ]) {
      const text = read(...file.split("/")).replace(/\s+/g, " ");
      if (!text.includes(stated)) fail(`${file}: the views list does not match VIEW_NAMES (${names.join(", ")})`);
    }
  }

  for (const file of ["packages/pm-docs-site/README.md", "docs/wiki/guide/Docs-Site-Package.md"]) {
    if (!read(...file.split("/")).includes(`\`schemaVersion\` ${supported.join(", ")}`)) {
      fail(`${file}: does not state \`schemaVersion\` ${supported.join(", ")} (what the package reads)`);
    }
  }
}

// The skill states the minimum package version it needs, never the current
// one, so a package release is not a skills change; it must exist.
const docsSiteSkill = read("skills", "pm-docs","references","pm-docs-site","operation.md");
const docsPackageVersion = JSON.parse(read("packages", "pm-docs-site", "package.json")).version as string;
const minimumText = /^Minimum package version: `([^`]+)`/m.exec(docsSiteSkill)?.[1];
const minimum = minimumText ? parseVersion(minimumText) : null;
const docsPackage = parseVersion(docsPackageVersion);
if (!minimum) fail("skills/pm-docs/references/pm-docs-site/operation.md: no `Minimum package version: `<version>`` line");
else if (!docsPackage) fail(`packages/pm-docs-site/package.json: version ${docsPackageVersion} is not SemVer`);
else if (isPrerelease(docsPackage)) fail(`packages/pm-docs-site/package.json: version ${docsPackageVersion} is a prerelease; prereleases are not used`);
else if (isPrerelease(minimum)) fail(`skills/pm-docs/references/pm-docs-site/operation.md: minimum package version ${minimumText} is a prerelease; prereleases are not used`);
else if (compareVersions(minimum, docsPackage) > 0) {
  fail(`skills/pm-docs/references/pm-docs-site/operation.md: minimum package version ${minimumText} is above the package's ${docsPackageVersion}`);
}

// The copied Astro Components Kit files must keep their MIT attribution.
const componentsKit = join(root, "packages", "pm-docs-site", "src", "components", "lib");
for (const name of readdirSync(componentsKit).filter((n) => n.endsWith(".astro"))) {
  if (!/MIT License/.test(readFileSync(join(componentsKit, name), "utf8"))) {
    fail(`packages/pm-docs-site/src/components/lib/${name}: missing the Astro Components Kit MIT attribution`);
  }
}

// This repository dogfoods its own rules: the section installed in AGENTS.md
// must be the reference, with the start marker's version removed as pm-setup
// writes it. Otherwise the agents working here follow stale rules.
const agents = read("AGENTS.md");
const installed = /<!-- pm-skills:start -->[\s\S]*?<!-- pm-skills:end -->/.exec(agents)?.[0];
const expected = section.replace(/<!-- pm-skills:start version=\d+ -->/, "<!-- pm-skills:start -->").trimEnd();
if (!installed) fail("AGENTS.md: no installed pm-skills section (run pm-setup)");
else if (installed !== expected) fail("AGENTS.md: the installed pm-skills section differs from AGENTS-section.md (run pm-setup)");

// The part above the managed section loads in every session: it stays 3,000
// characters or less and indexes every contributing page (ADR-021).
const contributingDir = join(root, "docs", "wiki", "contributing");
const contributing = readdirSync(contributingDir)
  .filter((file) => file.endsWith(".md") && !/(?:^|[\\/])(?:templates|__fixtures__)[\\/]/.test(file))
  .map((file) => `docs/wiki/contributing/${file}`);
for (const error of agentsTopErrors(agents, (path) => existsSync(join(root, path)), contributing)) fail(error);

// Rules moved out of the managed section live in pm-setup's references/
// (ADR-020): the section indexes them, every cited file exists, and no skill
// cites a moved rule without naming its file.
const setupRefs = join(skillsDir, "pm-setup", "references");
const ruleFileInputs = authored
  .flatMap((name) => {
    const refs = join(skillsDir, name, "references");
    const docs = existsSync(refs) ? (readdirSync(refs,{recursive:true}) as string[]).filter((file) => file.endsWith(".md") && !/(?:^|[\\/])(?:templates|__fixtures__)[\\/]/.test(file)) : [];
    return [`skills/${name}/SKILL.md`, ...docs.map((file) => `skills/${name}/references/${file}`)];
  })
  .filter((path) => existsSync(join(root, path)))
  .map((path) => ({ path, text: read(path) }));
for (const message of ruleFileErrors(section, ruleFileInputs, new Set(readdirSync(setupRefs)))) fail(message);

// The repository's own docs site is a package site: four files, with
// everything else in @purview-dev/pm-docs-site.
const SITE_FILES = ["package.json", "astro.config.ts", "bun.lock", ".gitignore"];
const SITE_GENERATED = ["node_modules", "dist", ".astro"];
const siteEntries = readdirSync(join(root, "docs-site")).filter((name) => !SITE_GENERATED.includes(name));
for (const name of siteEntries.filter((n) => !SITE_FILES.includes(n))) {
  fail(`docs-site: unexpected ${name} (a package site holds ${SITE_FILES.join(", ")})`);
}
for (const name of SITE_FILES.filter((n) => !siteEntries.includes(n))) fail(`docs-site: missing ${name}`);

// npm packs only the package's own folder, so the pm-docs-site package ships
// a copy of the repository's licence, which must not drift from it.
const packageLicence = join("packages", "pm-docs-site", "LICENSE.md");
if (existsSync(join(root, "packages", "pm-docs-site", "package.json"))) {
  if (!existsSync(join(root, packageLicence))) fail(`${packageLicence}: missing (copy LICENSE.md)`);
  else if (read(packageLicence) !== read("LICENSE.md")) fail(`${packageLicence}: differs from LICENSE.md (copy it again)`);

  // The consumer docs depend on `latest`, never a pinned version, so a copied
  // example follows new releases instead of naming a release that ages.
  for (const doc of ["packages/pm-docs-site/README.md", "docs/wiki/guide/Docs-Site-Package.md"]) {
    for (const message of specDrift(doc, read(doc))) fail(message);
  }
}

if (shipped.length !== 16 || capabilities.length !== shipped.length || capabilities.some(name => !shipped.includes(name)))
  fail("Capability inventory must match the 16 shipped skill folders.");
for (const [operation, owner] of aliases) {
  if (existsSync(join(skillsDir, operation, "SKILL.md"))) fail(`Retired skill remains discoverable: ${operation}`);
  if (!existsSync(capabilityPath(skillsDir, operation, "SKILL.md"))) fail(`Missing operation: ${operation}`);
  if (!read("skills", owner, "SKILL.md").includes(`references/${operation}/operation.md`)) fail(`Unrouted operation: ${operation}`);
}
if (errors.length) {
  console.error(errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}
const repoNote = repo.length ? `, ${repo.length} repo-local (${repo.sort().join(", ")})` : "";
console.log(`validate: ${shipped.length} skills OK${repoNote}`);
