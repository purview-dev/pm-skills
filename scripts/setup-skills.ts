import { spawnSync } from "node:child_process";
import { existsSync, lstatSync, mkdirSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { join, relative } from "node:path";

// Make this repository's own skills usable by agents without removing other installed skills.
//
//   bun scripts/setup-skills.ts        # link each folder (the default)
//   bun scripts/setup-skills.ts --cli  # install with `bunx skills add ./`
//
// The skills CLI copies a local source into .agents/skills/ and links the
// other agents to that copy, so its skills go stale until the next run; the
// default links straight to skills/ instead.

const root = join(import.meta.dir,"..");
const skillsDir = join(root, "skills");

// The skills CLI's agent IDs and the project folders they install into.
const targets = [
  { agent: "claude-code", dir: join(root, ".claude", "skills") },
  { agent: "universal", dir: join(root, ".agents", "skills") },
];

// Every skill this repository authors is linked, not only the shipped pm-* ones: `release` is
// repo-local (metadata.internal: true), so the CLI would never install it, and an agent working here
// still has to be able to read it.
const authored = readdirSync(skillsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(skillsDir, d.name, "SKILL.md")))
  .map((d) => d.name)
  .sort();

export function clearAuthoredSkills(dirs: string[], names: string[]) {
  for (const dir of dirs) {
    for (const name of names) {
      rmSync(join(dir, name), { recursive: true, force: true });
    }
  }
}

function clear() {
  clearAuthoredSkills(targets.map(({ dir }) => dir), authored);
}

function viaCli(): boolean {
  const args = ["skills", "add", "./", "-y", "--skill", "*", ...targets.flatMap((t) => ["--agent", t.agent])];
  const result = spawnSync("bunx", args, { cwd: root, stdio: "inherit", shell: process.platform === "win32" });
  return result.status === 0;
}

// A junction on Windows needs no administrator rights or developer mode; a
// directory symlink elsewhere.
function viaLinks() {
  for (const { dir } of targets) {
    mkdirSync(dir, { recursive: true });
    for (const name of authored) {
      symlinkSync(join(skillsDir, name), join(dir, name), process.platform === "win32" ? "junction" : "dir");
    }
  }
}

function missing(): string[] {
  return targets.flatMap(({ dir }) =>
    authored
      .filter((name) => !existsSync(join(dir, name, "SKILL.md")))
      .map((name) => relative(root, join(dir, name))),
  );
}

function linked(): boolean {
  return targets.every(({ dir }) => authored.every((name) => lstatSync(join(dir, name)).isSymbolicLink()));
}

if (import.meta.main) {
  clear();
  if (process.argv.includes("--cli")) {
    if (!viaCli() || missing().length > 0) {
      console.log("The skills CLI did not install every skill; linking them directly.");
      clear();
      viaLinks();
    }
  } else {
    viaLinks();
  }

  const gaps = missing();
  if (gaps.length) {
    console.error(`Not installed:\n${gaps.map((g) => `- ${g}`).join("\n")}`);
    process.exit(1);
  }
  const kind = linked() ? "linked" : "copied";
  console.log(`setup-skills: ${authored.length} skills ${kind} into ${targets.map((t) => relative(root, t.dir)).join(", ")}`);
}
