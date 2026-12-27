import { execFileSync } from "node:child_process";
import { join } from "node:path";

import { compare, format, isPrerelease, parse } from "./semver.ts";

// Compares HEAD with the version already merged to main, so a released version
// is never merged twice. CI passes the pull request's base commit; the
// pre-push hook defaults to the merge base with origin/main.
//
// - Releases are stable SemVer versions. A prerelease version is refused.
// - The version only moves forward, to a version with no tag.
// - A change under skills/ ships in a release, so it must raise the rules
//   version (the version=N marker, package.json's major) past main's.
// - Anything else (docs, CI, scripts, package metadata) may keep the version,
//   or move it forward within the same rules version.

const root = join(import.meta.dir, "..");
const section = "skills/pm-setup/references/AGENTS-section.md";
const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const tryGit = (...args: string[]) => {
  try {
    return git(...args);
  } catch {
    return "";
  }
};

let base = process.argv[2];
if (!base) {
  if (!tryGit("rev-parse", "-q", "--verify", "origin/main")) {
    console.log("check-version: no origin/main; skipped (CI runs it).");
    process.exit(0);
  }
  base = git("merge-base", "HEAD", "origin/main");
}

const marker = (text: string) => {
  const found = /<!-- pm-skills:start version=(\d+) -->/.exec(text)?.[1];
  return found === undefined ? null : Number(found);
};
const versionOf = (text: string) => JSON.parse(text).version as string;
const tagged = (version: string) => tryGit("tag", "--list", `v${version}`) !== "";

const errors: string[] = [];
const current = { version: versionOf(git("show", "HEAD:package.json")), marker: marker(git("show", `HEAD:${section}`)) };
const merged = { version: versionOf(git("show", `${base}:package.json`)), marker: marker(tryGit("show", `${base}:${section}`)) };
const now = parse(current.version);
const was = parse(merged.version);
if (!now) errors.push(`package.json: version "${current.version}" is not SemVer (MAJOR.MINOR.PATCH)`);
if (current.marker === null) errors.push(`${section}: no version=N start marker`);

const changed = git("diff", "--name-only", `${base}...HEAD`).split("\n").filter(Boolean);
const skills = changed.some((p) => p.startsWith("skills/"));
const bumped = current.version !== merged.version;

if (now && isPrerelease(now)) errors.push(`package.json: version "${current.version}" is a prerelease; prereleases are not used.`);
if (now && was && compare(now, was) < 0) errors.push(`package.json: v${current.version} is older than v${merged.version} on main.`);
// Merging the existing unreleased prerelease line as its stable version keeps the rules version.
const finishingPrerelease =
  !!was && isPrerelease(was) && !!now && !isPrerelease(now) &&
  now.major === was.major && now.minor === was.minor && now.patch === was.patch &&
  current.marker === merged.marker;
if (skills && current.marker !== null && merged.marker !== null && current.marker <= merged.marker && !finishingPrerelease) {
  errors.push(
    `skills changed but rules v${current.marker} is already on main. Run 'just bump major' then pm-setup, so this release is v${merged.marker + 1}.`,
  );
}
if (skills && !bumped) {
  errors.push(`skills changed but package.json is still v${current.version}, the version on main. Run 'just bump major' then pm-setup.`);
}
if (bumped && now && tagged(format(now))) errors.push(`package.json is v${current.version}, but tag v${current.version} already exists.`);

// The pm-docs-site package has its own version, published to npm by
// .github/workflows/publish-pm-docs-site.yml under the pm-docs-site-v{version}
// tag. The same rules apply to it: stable SemVer, only forward, and never a
// released version, so a merge to main can only publish a new version or skip.
const packageFile = "packages/pm-docs-site/package.json";
const packageTagged = (version: string) => tryGit("tag", "--list", `pm-docs-site-v${version}`) !== "";
const packageHead = tryGit("show", `HEAD:${packageFile}`);
let packageLine = "";
if (packageHead) {
  const pkgVersion = versionOf(packageHead);
  const pkgBase = tryGit("show", `${base}:${packageFile}`);
  const pkgWasVersion = pkgBase ? versionOf(pkgBase) : null;
  const pkgNow = parse(pkgVersion);
  const pkgWas = pkgWasVersion ? parse(pkgWasVersion) : null;
  const pkgBumped = pkgVersion !== pkgWasVersion;
  if (!pkgNow) errors.push(`${packageFile}: version "${pkgVersion}" is not SemVer (MAJOR.MINOR.PATCH)`);
  if (pkgNow && isPrerelease(pkgNow)) errors.push(`${packageFile}: version "${pkgVersion}" is a prerelease; prereleases are not used.`);
  if (pkgNow && pkgWas && compare(pkgNow, pkgWas) < 0) errors.push(`${packageFile}: ${pkgVersion} is older than ${pkgWasVersion} on main.`);
  if (pkgBumped && pkgNow && packageTagged(format(pkgNow))) errors.push(`${packageFile} is ${pkgVersion}, but tag pm-docs-site-v${pkgVersion} already exists.`);
  packageLine = ` pm-docs-site ${pkgVersion}${pkgBumped && pkgWasVersion ? ` (was ${pkgWasVersion})` : ""}.`;
}

if (errors.length) {
  console.error(errors.map((e) => `- ${e}`).join("\n"));
  process.exit(1);
}
console.log(
  (skills
    ? `check-version: skills changed; v${merged.version} -> v${current.version}, rules v${merged.marker} -> v${current.marker}.`
    : `check-version: no skills changed; v${current.version}${bumped ? ` (was v${merged.version})` : ""}.`) + packageLine,
);
