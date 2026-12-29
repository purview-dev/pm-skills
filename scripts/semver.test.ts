import { afterEach, describe, expect, it } from "bun:test";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { bump, compare, format, parse, type Part } from "./semver.ts";

const v = (text: string) => {
  const parsed = parse(text);
  if (!parsed) throw new Error(`not a version: ${text}`);
  return parsed;
};
const next = (from: string, part: Part) => format(bump(v(from), part));

describe("parse and format", () => {
  it("reads stable versions and historical prerelease versions, and rejects the rest", () => {
    for (const text of ["2.4.2", "19.0.0-pre.1", "2.4.3-prerelease", "1.0.0-rc.1.2", "1.0.0-x-y.0"]) expect(format(v(text))).toBe(text);
    expect(format(v("v2.4.2"))).toBe("2.4.2");
    for (const text of ["2.4", "02.4.2", "2.4.2-", "2.4.2-pre.01", "2.4.2-pre..1", "2.4.2+build"]) expect(parse(text)).toBeNull();
  });
});

describe("compare", () => {
  it("orders by SemVer precedence", () => {
    const ordered = ["1.0.0-alpha", "1.0.0-alpha.1", "1.0.0-alpha.beta", "1.0.0-beta", "1.0.0-beta.2", "1.0.0-beta.11", "1.0.0-rc.1", "1.0.0", "1.0.1-pre.1", "1.0.1", "1.1.0-pre.1", "2.0.0-pre.1", "2.0.0"];
    const shuffled = [...ordered].reverse().map(v);
    expect(shuffled.sort(compare).map(format)).toEqual(ordered);
    expect(compare(v("19.0.0-pre.2"), v("19.0.0-pre.2"))).toBe(0);
  });
});

describe("bump", () => {
  it("bumps a stable version to a stable version", () => {
    expect(next("2.4.2", "patch")).toBe("2.4.3");
    expect(next("2.4.2", "minor")).toBe("2.5.0");
    expect(next("2.4.2", "major")).toBe("3.0.0");
  });

  it("refuses a prerelease input", () => {
    for (const part of ["patch", "minor", "major"] as const) {
      expect(() => next("2.5.0-pre.2", part)).toThrow(/prerelease/);
    }
  });

  it("always moves forward", () => {
    const parts: Part[] = ["patch", "minor", "major"];
    for (const from of ["2.4.2", "19.0.0", "26.0.0"]) {
      for (const part of parts) expect(compare(bump(v(from), part), v(from))).toBeGreaterThan(0);
    }
  });
});

// The scripts read and write the repository they live in, so each test copies them into a scratch repository.
describe("bump-version.ts and check-version.ts", () => {
  // Each test runs git and bun a dozen times.
  const SLOW = 60_000;
  const temps: string[] = [];
  afterEach(() => {
    for (const dir of temps.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  const git = (root: string, ...args: string[]) => {
    const result = Bun.spawnSync(["git", "-C", root, "-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...args], { stdout: "pipe", stderr: "pipe" });
    return result.stdout.toString().trim();
  };
  const run = (root: string, script: string, ...args: string[]) => {
    const result = Bun.spawnSync(["bun", join(root, "scripts", script), ...args], { cwd: root, stdout: "pipe", stderr: "pipe" });
    return { code: result.exitCode, out: (result.stdout.toString() + result.stderr.toString()).trim() };
  };

  function scratch(version: string, rules: number): string {
    const root = mkdtempSync(join(tmpdir(), "pm-version-"));
    temps.push(root);
    mkdirSync(join(root, "scripts"));
    for (const file of ["bump-version.ts", "check-version.ts", "semver.ts", "install-manifest.ts"]) copyFileSync(join(import.meta.dir, file), join(root, "scripts", file));
    mkdirSync(join(root, "skills", "pm-setup", "references"), { recursive: true });
    const sourceSetup = join(import.meta.dir, "..", "skills", "pm-setup");
    const setup = join(root, "skills", "pm-setup");
    mkdirSync(join(setup, "scripts"));
    for (const file of ["install.ts", "capabilities.ts"]) copyFileSync(join(sourceSetup, "scripts", file), join(setup, "scripts", file));
    copyFileSync(join(sourceSetup, "references", "capabilities.json"), join(setup, "references", "capabilities.json"));
    const owners = Object.keys(JSON.parse(readFileSync(join(setup, "references", "capabilities.json"), "utf8")));
    for (const owner of owners) {
      const folder = join(root, "skills", owner);
      mkdirSync(folder, { recursive: true });
      writeFileSync(join(folder, "SKILL.md"), `# ${owner}\n`);
    }
    writeFileSync(join(setup, "version.txt"), `${rules}\n`);
    mkdirSync(join(root, "skills", "pm-setup","references","pm-init", "templates"), { recursive: true });
    writeFileSync(join(root, "package.json"), `{\n\t"name": "x",\n\t"version": "${version}"\n}\n`);
    writeFileSync(join(root, "skills", "pm-setup", "references", "AGENTS-section.md"), `<!-- pm-skills:start version=${rules} -->\nrules\n<!-- pm-skills:end -->\n`);
    writeFileSync(join(root, "skills", "pm-setup","references","pm-init", "templates", "config.md"), `# PM configuration\n\n- Rules version: ${rules}\n`);
    git(root, "init", "-q", "-b", "main");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "init");
    return root;
  }
  const version = (root: string) => JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version;
  const markerOf = (root: string) => /version=(\d+)/.exec(readFileSync(join(root, "skills", "pm-setup", "references", "AGENTS-section.md"), "utf8"))![1];

  it("bumps stable versions and moves the rules version only when the major rises", () => {
    const root = scratch("18.0.0", 18);
    expect(run(root, "bump-version.ts", "major").code).toBe(0);
    expect([version(root), markerOf(root)]).toEqual(["19.0.0", "19"]);
    const manifest = JSON.parse(readFileSync(join(root, "skills", "pm-setup", "references", "install-manifest.json"), "utf8"));
    expect(manifest.version).toBe(19);
    expect(Object.keys(manifest.bundles)).toHaveLength(16);
    expect(readFileSync(join(root, "skills", "pm-setup","references","pm-init", "templates", "config.md"), "utf8")).toContain("Rules version: 19");
    expect(run(root, "bump-version.ts", "patch").code).toBe(0);
    expect(version(root)).toBe("19.0.1");
    expect(run(root, "bump-version.ts", "minor").code).toBe(0);
    expect(version(root)).toBe("19.1.0");
    expect(run(root, "bump-version.ts", "set", "19.1.1").code).toBe(0);
    expect(version(root)).toBe("19.1.1");
  }, SLOW);

  it("refuses prerelease versions, a spent tag, a move back, and a skipped major", () => {
    const root = scratch("2.4.2", 2);
    git(root, "tag", "v2.4.3");
    expect(run(root, "bump-version.ts", "patch").out).toContain("already exists");
    expect(run(root, "bump-version.ts", "set", "2.4.1").out).toContain("not after");
    expect(run(root, "bump-version.ts", "set", "4.0.0").out).toContain("skips a major");
    expect(run(root, "bump-version.ts", "premajor").code).toBe(2);
    expect(run(root, "bump-version.ts", "prerelease").code).toBe(2);
    expect(run(root, "bump-version.ts", "set", "2.4.3-beta.1").out).toContain("prereleases are not used");
    expect(run(root, "bump-version.ts", "patch", "--preid", "rc").code).toBe(1);
    expect(version(root)).toBe("2.4.2");
  }, SLOW);

  it("check-version requires a major bump for skills changes and refuses prereleases", () => {
    const root = scratch("19.0.0", 19);
    const base = git(root, "rev-parse", "HEAD");
    git(root, "switch", "-q", "-c", "feature");
    writeFileSync(join(root, "skills", "pm-setup","references","pm-init", "templates", "more.md"), "# More\n");
    run(root, "bump-version.ts", "patch");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "feat: change");
    const result = run(root, "check-version.ts", base);
    expect(result.code).toBe(1);
    expect(result.out).toContain("rules v19 is already on main");

    git(root, "switch", "-q", "main");
    git(root, "switch", "-q", "-c", "major");
    writeFileSync(join(root, "skills", "pm-setup","references","pm-init", "templates", "more.md"), "# More\n");
    run(root, "bump-version.ts", "major");
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "feat: rules 20");
    expect(run(root, "check-version.ts", base)).toMatchObject({ code: 0 });

    git(root, "switch", "-q", "main");
    git(root, "switch", "-q", "-c", "pre");
    const text = readFileSync(join(root, "package.json"), "utf8").replace('"19.0.0"', '"19.1.0-pre.1"');
    writeFileSync(join(root, "package.json"), text);
    git(root, "add", "-A");
    git(root, "commit", "-q", "-m", "chore(release): prerelease");
    const pre = run(root, "check-version.ts", base);
    expect(pre.code).toBe(1);
    expect(pre.out).toContain("prereleases are not used");

    // Releasing an existing unreleased prerelease line as stable keeps its rules version.
    const line = scratch("19.0.0-pre.1", 19);
    const lineBase = git(line, "rev-parse", "HEAD");
    git(line, "switch", "-q", "-c", "stable");
    writeFileSync(join(line, "package.json"), readFileSync(join(line, "package.json"), "utf8").replace('"19.0.0-pre.1"', '"19.0.0"'));
    writeFileSync(join(line, "skills", "pm-setup","references","pm-init", "templates", "extra.md"), "# Extra\n");
    git(line, "add", "-A");
    git(line, "commit", "-q", "-m", "chore(release): v19.0.0");
    expect(run(line, "check-version.ts", lineBase)).toMatchObject({ code: 0 });
  }, SLOW);
});
