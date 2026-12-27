import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "bun:test";

// The pm-docs-site publish workflow authenticates to npm with trusted
// publishing (OIDC), as purview-dev/astroc4's release.yml does, so these are
// security and release properties, not style. A test is the only place they can
// be checked without running Actions, and a regression fails its pull request.

const root = join(import.meta.dir, "..");

/** The workflow without its full-line comments: assert the configuration, not the prose. */
const code = (path: string) =>
  readFileSync(join(root, path), "utf8")
    .split(/\r?\n/)
    .filter((line) => !/^\s*#/.test(line))
    .join("\n");

const publish = code(".github/workflows/publish-pm-docs-site.yml");
const ci = code(".github/workflows/ci.yml");
const pkg = JSON.parse(readFileSync(join(root, "packages/pm-docs-site/package.json"), "utf8"));

describe("the pm-docs-site publish workflow", () => {
  it("authenticates with trusted publishing, not a token", () => {
    expect(publish).toMatch(/id-token:\s*write/);
    expect(publish).not.toMatch(/NODE_AUTH_TOKEN/);
    expect(publish).not.toMatch(/NPM_TOKEN/);
    expect(publish).not.toMatch(/secrets\./);
    expect(publish).not.toMatch(/_authToken/);
  });

  it("does not let setup-node install an auth placeholder", () => {
    expect(publish).not.toMatch(/registry-url/);
  });

  it("asserts the preconditions trusted publishing needs", () => {
    expect(publish).toMatch(/npm@\^11\.5\.1/);
    expect(publish).toMatch(/ACTIONS_ID_TOKEN_REQUEST_URL/);
  });

  it("leaves provenance to npm, which attaches it under trusted publishing", () => {
    expect(publish).not.toMatch(/--provenance/);
  });

  it("says how to fix an unconfigured trusted publisher", () => {
    expect(publish).toMatch(/ENEEDAUTH/);
    expect(publish).toMatch(/npm trust github @purview-dev\/pm-docs-site --repo purview-dev\/pm-skills --file publish-pm-docs-site\.yml --allow-publish/);
  });

  it("only runs on a bump of the package's version, or by hand", () => {
    expect(publish).toMatch(/paths:\s*\n\s*-\s*packages\/pm-docs-site\/package\.json/);
    expect(publish).toMatch(/workflow_dispatch:/);
  });

  it("skips a version whose tag exists, and checks the version first", () => {
    expect(publish).toMatch(/TAG_PREFIX: pm-docs-site-v/);
    expect(publish).toMatch(/REL001/);
    expect(publish).toMatch(/git rev-parse -q --verify "refs\/tags\/\$\{TAG\}"/);
    expect(publish).toMatch(/REL002/);
    expect(publish).toMatch(/fetch-depth: 0/);
  });

  it("publishes only from main", () => {
    expect(publish).toMatch(/REL003/);
    expect(publish).toMatch(/"\$\{GITHUB_REF\}" != "refs\/heads\/main"/);
  });

  it("skips a version already on the registry", () => {
    expect(publish).toMatch(/npm view "\$\{PACKAGE\}@/);
    expect(publish).toMatch(/steps\.registry\.outputs\.published != 'true'/);
  });

  it("publishes stable versions only, under the latest dist-tag", () => {
    expect(publish).toMatch(/--tag latest/);
    expect(publish).not.toMatch(/--tag prerelease|dist-tag=|--prerelease/);
    expect(publish).toMatch(/is not stable SemVer/);
  });

  it("runs publishing inside the npm environment", () => {
    expect(publish).toMatch(/environment:\s*\n\s*name:\s*npm/);
  });

  it("tests, checks, and builds before it checks the exports and publishes", () => {
    const order = ["run: bun test", "run: bun run check", "run: bun run build", "node scripts/check-exports.ts", "npm publish"].map((step) => publish.indexOf(step));
    expect(order.every((index) => index > -1)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("tags the release only after a successful publish, never as the latest release", () => {
    expect(publish.indexOf("gh release create")).toBeGreaterThan(publish.indexOf("npm publish"));
    expect(publish).toMatch(/--latest=false/);
    expect(publish).toMatch(/contents:\s*write/);
  });

  it("serializes releases", () => {
    expect(publish).toMatch(/concurrency:\s*\n\s*group:\s*publish-pm-docs-site-/);
    expect(publish).toMatch(/cancel-in-progress:\s*false/);
  });
});

describe("the pm-docs-site package", () => {
  it("builds and checks the exports on every pack, so a local publish cannot ship a missing build", () => {
    expect(pkg.scripts.prepack).toBe("node scripts/build.ts && node scripts/check-exports.ts");
    expect(pkg.scripts.prepublishOnly).toBeUndefined();
  });
});

describe("the CI workflow", () => {
  it("holds no npm credential", () => {
    expect(ci).not.toMatch(/NODE_AUTH_TOKEN|NPM_TOKEN/);
  });

  it("checks the version on every pull request", () => {
    expect(ci).toMatch(/bun scripts\/check-version\.ts/);
  });

  it("requires current release evidence when a pull request ships a new version", () => {
    expect(ci).toMatch(/bun evaluations\/release-gate\.ts check/);
    expect(ci).toMatch(/base_version=.*package\.json/);
    expect(ci).toMatch(/head_version=.*package\.json/);
    expect(ci).toMatch(/if \[ "\$\{base_version\}" = "\$\{head_version\}" \]; then/);
    const justfile = readFileSync(join(root, "justfile"), "utf8");
    expect(justfile).toMatch(/^release-gate:\r?\n(?:[ \t]+\S.*\r?\n?)+/m);
  });

  it("keeps the release workflow re-runnable after evidence lands", () => {
    const release = code(".github/workflows/release.yml");
    expect(release).toMatch(/workflow_dispatch:/);
    expect(release).toMatch(/paths:\s*\n\s*-\s*package\.json\s*\n\s*-\s*evaluations\/release-evidence\.json/);
    expect(release).toMatch(/bun evaluations\/release-gate\.ts check/);
  });

  it("checks the tag before requiring release evidence", () => {
    const release = code(".github/workflows/release.yml");
    const tagCheck = release.indexOf('refs/tags/v${version}');
    const gate = release.indexOf("bun evaluations/release-gate.ts check");
    expect(tagCheck).toBeGreaterThan(-1);
    expect(gate).toBeGreaterThan(tagCheck);
    expect(release).toMatch(/steps\.tag\.outputs\.exists != 'true'/);
  });

  it("runs every just demo-check step, as the justfile does", () => {
    const justfile = readFileSync(join(root, "justfile"), "utf8");
    // The recipe may name a prerequisite before its steps (`demo-check: docs-build`);
    // CI mirrors that too, as its own "Build the package" step.
    const recipe = /^demo-check:(?:[ \t]+[^\r\n]*)?\r?\n((?:[ \t]+\S.*\r?\n?)+)/m.exec(justfile);
    expect(recipe).not.toBeNull();
    const steps = recipe![1]!
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.replace(/^cd \S+ && /, ""));
    expect(steps.length).toBeGreaterThan(0);
    for (const step of steps) expect(ci).toContain(step);
  });
});
