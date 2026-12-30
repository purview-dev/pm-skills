import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, relative } from "node:path";

import { describe, expect, it } from "bun:test";

import { main } from "../skills/pm-help/scripts/context.ts";

// The performance budgets in the managed section (`## Performance`). They are
// checked in both places the layer runs: this repository (a grown PM state) and
// an installed consumer (what `npx skills add` plus `pm-init` produces, the case
// that actually represents use). A change that slows either fails its test
// rather than being noticed later as a slower session.

const root = join(import.meta.dir,"..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

const SECTION_MAX_CHARS = 15_000;
const REPO_ALWAYS_MAX_TOKENS = 2_600;
const INSTALLED_ALWAYS_MAX_TOKENS = 2_100;
const INSTALLED_SESSION_MAX_TOKENS = 25_000;
const SKILL_FILE_MAX_TOKENS = 5_000;

interface Session {
  id: string;
  tokens: number;
  missing: string[];
}
interface Report {
  sessions: Session[];
}

function report(at: string, home: string): Report {
  const { code, out } = main(["--root", at, "--format", "json"], { cwd: at, home });
  expect(code).toBe(0);
  return JSON.parse(out) as Report;
}

const session = (r: Report, id: string) => r.sessions.find((s) => s.id === id);

/**
 * A consumer as `npx skills add` and `pm-init` leave it: skills under
 * `.claude/skills/`, the managed section in `AGENTS.md`, and the `pm-init`
 * templates as the PM root. A private home folder keeps the developer's own
 * installed skills out of the measurement.
 */
function installConsumer(): string {
  const dir = mkdtempSync(join(tmpdir(), "pm-consumer-"));
  mkdirSync(join(dir, ".claude", "skills"), { recursive: true });
  mkdirSync(join(dir, "home"), { recursive: true });
  for (const name of readdirSync(join(root, "skills"))) {
    cpSync(join(root, "skills", name), join(dir, ".claude", "skills", name), { recursive: true });
  }

  const section = read("skills/pm-setup/references/AGENTS-section.md");
  writeFileSync(join(dir, "AGENTS.md"), `${section.replace(/<!-- pm-skills:start version=\d+ -->/, "<!-- pm-skills:start -->").trimEnd()}\n`);

  const templates = join(root, "skills", "pm-setup","references","pm-init", "templates");
  const pmFiles: Record<string, string> = {
    "briefs-README.md": "briefs/README.md",
    "decisions-README.md": "decisions/README.md",
    "inbox-README.md": "inbox/README.md",
    "research-README.md": "research/README.md",
  };
  for (const folder of ["briefs", "decisions", "inbox", "research"]) mkdirSync(join(dir, "planning", folder), { recursive: true });
  for (const name of readdirSync(templates)) {
    const target = pmFiles[name] ?? name;
    const text = readFileSync(join(templates, name), "utf8").replace(/\{\{PM_ROOT\}\}/g, "planning/");
    writeFileSync(join(dir, "planning", target), text);
  }
  return dir;
}

describe("the performance budgets", () => {
  it("keeps multi-operation routers concise and their default procedure reachable", () => {
    for (const name of ["setup","help","discover","roadmap","status","design","execute","verify","ship"]) {
      const folder = `skills/pm-${name}`;
      const router = read(`${folder}/SKILL.md`);
      expect(router.length).toBeLessThan(2200);
      expect(router).toContain("references/procedure.md");
      expect(read(`${folder}/references/procedure.md`).length).toBeGreaterThan(500);
    }
  });
  it("keeps the managed section at 15,000 characters or less", () => {
    expect(read("skills/pm-setup/references/AGENTS-section.md").length).toBeLessThanOrEqual(SECTION_MAX_CHARS);
  });

  // A file a skill reads at one step is 5,000 estimated tokens or less: a skill
  // that grows past it splits its steps into references/ (the pm-docs-site skill
  // did, and pm-export's format rules moved out).
  it("keeps every file a skill reads at one step at 5,000 estimated tokens or less", () => {
    const files: string[] = [];
    for (const name of readdirSync(join(root, "skills"))) {
      const dir = join(root, "skills", name);
      files.push(join(dir, "SKILL.md"));
      for (const sub of ["references", "templates"]) {
        const at = join(dir, sub);
        if (!existsSync(at)) continue;
        for (const file of readdirSync(at, { recursive: true }) as string[]) {
          if (file.endsWith(".md")) files.push(join(at, file));
        }
      }
    }

    const over = files
      .filter((file) => existsSync(file))
      .map((file) => ({
        file: relative(root, file).split("\\").join("/"),
        tokens: Math.ceil(readFileSync(file, "utf8").length / 4),
      }))
      .filter((entry) => entry.tokens > SKILL_FILE_MAX_TOKENS);

    expect(over).toEqual([]);
  });

  it("keeps this repository's always session at 3,000 estimated tokens or less", () => {
    const always = session(report(root, homedir()), "always");
    expect(always).toBeDefined();
    expect(always!.tokens).toBeLessThanOrEqual(REPO_ALWAYS_MAX_TOKENS);
  });

  it("keeps an installed consumer's always session at 2,500 estimated tokens or less", () => {
    const dir = installConsumer();
    try {
      const always = session(report(dir, join(dir, "home")), "always");
      expect(always).toBeDefined();
      expect(always!.tokens).toBeLessThanOrEqual(INSTALLED_ALWAYS_MAX_TOKENS);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps every installed consumer session at 25,000 estimated tokens or less", () => {
    const dir = installConsumer();
    try {
      const installed = report(dir, join(dir, "home"));
      for (const item of installed.sessions) {
        if (item.id === "always") continue;
        // A custom design handoff may be the consumer's own workflow skill, so it is outside the layer's budget; `tokensWithoutHandoff`
        // removes it when it is installed.
        expect(item.tokensWithoutHandoff ?? item.tokens).toBeLessThanOrEqual(INSTALLED_SESSION_MAX_TOKENS);
      }
      // An incomplete install shows up as a missing skill or reference, which
      // would make the numbers above meaningless.
      for (const item of installed.sessions) {
        expect({ id: item.id, missing: item.missing.filter((entry) => !entry.startsWith("handoff ")) }).toEqual({ id: item.id, missing: [] });
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("keeps the slow tests out of `just test`", () => {
    const justfile = read("justfile");
    const test = /^test:\r?\n((?:[ \t]+\S.*\r?\n?)+)/m.exec(justfile)?.[1] ?? "";
    expect(test).toContain("--path-ignore-patterns");
    expect(test).toContain("pm-next/scripts/sync.test.ts");
    // pm-next's fast contract test may run, but only before the ignore flag:
    // its slow sync test is the one `test-pm-sync` runs.
    expect(test.slice(0, test.indexOf("--path-ignore-patterns"))).toContain("skills/pm-session/references/pm-next/");
    expect(justfile).toMatch(/^test-pm-sync:\r?\n[ \t]+bun test skills\/pm-session\/references\/pm-next\//m);
    // pm-ship's poll-loop tests are fast; its git-backed land test is not.
    expect(test).toContain("pm-ship/scripts/land.test.ts");
    expect(justfile).toMatch(/^test-pm-ship-land:\r?\n[ \t]+bun test skills\/pm-ship\/scripts\/land\.test\.ts/m);
    expect(justfile).toMatch(/^lint-check:.*test-pm-ship-land/m);
    expect(test).toContain("pm-setup/scripts/install.test.ts");
    expect(justfile).toMatch(/^test-install:\r?\n[ \t]+bun test skills\/pm-setup\/scripts\/install\.test\.ts/m);
    expect(justfile).toMatch(/^lint-check:.*test-install/m);
    const ci = read(".github/workflows/ci.yml");
    expect(ci).toContain("bun test skills/pm-setup/scripts/install.test.ts --timeout 15000");
    expect(ci).toContain("--path-ignore-patterns='**/pm-setup/scripts/install.test.ts'");
    expect(test).toContain("pm-setup/scripts/assess.test.ts");
    expect(justfile).toMatch(/^test-assess:\r?\n[ \t]+bun test skills\/pm-setup\/scripts\/assess\.test\.ts/m);
    expect(justfile).toMatch(/^lint-check:.*test-assess/m);
    expect(ci).toContain("bun test skills/pm-setup/scripts/assess.test.ts --timeout 15000");
    expect(ci).toContain("--path-ignore-patterns='**/pm-setup/scripts/assess.test.ts'");
    expect(test).toContain("pm-verify/scripts/receipt.test.ts");
    expect(justfile).toMatch(/^test-receipt:\r?\n[ \t]+bun test skills\/pm-verify\/scripts\/receipt\.test\.ts/m);
    expect(justfile).toMatch(/^lint-check:.*test-receipt/m);
    expect(ci).toContain("bun test skills/pm-verify/scripts/receipt.test.ts --timeout 15000");
    expect(ci).toContain("--path-ignore-patterns='**/pm-verify/scripts/receipt.test.ts'");
  });

  it("keeps the docs-site package suite out of the pre-push path", () => {
    const justfile = read("justfile");
    const verifyDeps = /^verify:([^\r\n]*)/m.exec(justfile)?.[1] ?? "";
    const verifyBody = /^verify:[^\r\n]*\r?\n((?:[ \t]+\S.*\r?\n?)+)/m.exec(justfile)?.[1] ?? "";
    expect(verifyDeps).not.toContain("package-test");
    expect(verifyBody).not.toContain("package-test");
    expect(justfile).toMatch(/^lint-check:.*package-test/m);
    expect(read(".config/lefthook.yml")).toMatch(/pre-push:[\s\S]*run: just verify/);
  });
});
