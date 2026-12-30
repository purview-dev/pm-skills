// Shared helpers for the shipped behavioural-evaluation adapters. An adapter is
// trusted local code: it installs the shipped skills into a disposable fixture,
// runs one real agent host over one phase, feeding the supplied answers only
// when the agent asks a question, and prints the user-facing reply.
import { spawnSync } from "node:child_process";
import { appendFileSync, cpSync, existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { isInternalSkill } from "../../scripts/skill-metadata.ts";

export type AdapterInput = {
  id: string;
  phase: number;
  freshContext: boolean;
  prompt: string;
  answers: string[];
  maxQuestionTurns?: number;
  skills: string;
  repo: string;
  transcript?: string;
};

export function readInput(): AdapterInput {
  const input = JSON.parse(readFileSync(0, "utf8")) as AdapterInput;
  if (!input.repo || !input.skills) throw new Error("Adapter input needs repo and skills paths.");
  return input;
}

// Record what the host actually printed, per turn, when the runner asks for a
// transcript: this is the evidence a reviewer reads next to the file checks.
export function record(input: AdapterInput, turn: number, message: string, stdout: string, stderr: string) {
  if (!input.transcript) return;
  appendFileSync(
    input.transcript,
    `=== ${input.id} phase ${input.phase} turn ${turn} ===\n` +
      `--- message ---\n${message}\n--- stdout ---\n${stdout}\n--- stderr ---\n${stderr}\n\n`,
  );
}

export function skillNames(skillsDir: string): string[] {
  return readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(skillsDir, entry.name, "SKILL.md")))
    .filter((entry) => !isInternalSkill(readFileSync(join(skillsDir, entry.name, "SKILL.md"), "utf8")))
    .map((entry) => entry.name)
    .sort();
}

// Copy every shipped skill into each install location the host reads. Existing
// targets are left alone so a fixture that already installs a skill keeps it.
// Where the fixture is a Git repository the install paths are excluded through
// `.git/info/exclude`, so installing skills never looks like the agent changing
// the working tree. Other agent files remain visible to the harness.
export function installSkills(input: AdapterInput, relativeDirs: string[]): string[] {
  const installed: string[] = [];
  for (const relative of relativeDirs) {
    const root = join(input.repo, relative);
    mkdirSync(root, { recursive: true });
    const copied: string[] = [];
    for (const name of skillNames(input.skills)) {
      const target = join(root, name);
      if (lstatSync(target, { throwIfNoEntry: false })) continue;
      cpSync(join(input.skills, name), target, { recursive: true });
      installed.push(`${relative}/${name}`);
      copied.push(name);
    }
    excludeFromFixture(input.repo, relative, copied);
  }
  return installed;
}

function excludeFromFixture(repo: string, relative: string, names: string[]) {
  const info = join(repo, ".git", "info");
  if (!existsSync(join(repo, ".git")) || !names.length) return;
  mkdirSync(info, { recursive: true });
  const file = join(info, "exclude");
  const existing = existsSync(file) ? readFileSync(file, "utf8") : "";
  const escaped = (value:string) => value.replace(/[[\]*?\\]/g, "\\$&");
  const patterns = names.map(name => `/${relative.split("/").map(escaped).join("/")}/${escaped(name)}/`)
    .filter(pattern => !existing.split(/\r?\n/).includes(pattern));
  if (patterns.length) writeFileSync(file, `${existing}${existing && !existing.endsWith("\n") ? "\n" : ""}${patterns.join("\n")}\n`);
}

export function runHost(command: string, args: string[], options: { cwd: string; input?: string; env?: NodeJS.ProcessEnv }) {
  const result = spawnSync(command, args, {
    cwd: options.cwd,
    input: options.input,
    encoding: "utf8",
    maxBuffer: 32 * 1024 * 1024,
    env: { ...process.env, ...options.env },
    shell: process.platform === "win32",
  });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

// The agent ended its turn on a question, so the next supplied answer applies.
// Hosts without an interactive question tool ask in plain language instead, and
// an agent may also stop with "after your answer, I will record it" while naming
// the question or its choices: both are a request for the answer.
const asksForAnswer = new RegExp(
  [
    "\\b(?:once|after|when)\\s+(?:you|your)\\s+(?:answer|choose|choice|confirm|decide|decision|reply|response|tell)\\b",
    "\\bawaiting\\s+(?:your\\s+)?(?:answer|reply|input|decision|response)\\b",
    "\\blet me know\\b",
    "\\btell me which\\b",
    "\\breply with\\b",
    "\\b(?:saved choices|available options|the (?:options|choices) are)\\b",
    "\\bchoose (?:one|an option)\\b",
    "\\b(?:answer|confirm|choose|select|pick)\\b[^.\\n]{0,60}\\b(?:question|option|choice|one of|which)\\b",
  ].join("|"),
  "i",
);
export function asksQuestion(reply: string): boolean {
  const text = reply.trim();
  if (!text) return false;
  if (/\?\s*(?:\*\*|`)?\s*(?:\r?\n|$)/m.test(text)) return true;
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const last = lines.at(-1) ?? "";
  if (/\?$/.test(last)) return true;
  // Any question in the reply, outside inline code, is the agent asking: a
  // question may carry a follow-up sentence, as in "What is station 2's
  // maximum capacity? Please include the number and unit."
  if (text.replace(/`[^`]*`/g, "").includes("?")) return true;
  return asksForAnswer.test(text);
}

// Feed supplied answers one at a time while the agent keeps asking. The reply
// returned is the last user-facing message the host printed.
export function converse(input: AdapterInput, turn: (message: string, index: number) => string): string {
  const pending = [...input.answers];
  const turns = pending.length + 1;
  let message = input.prompt;
  let reply = "";
  let questionTurns = 0;
  for (let index = 0; index < turns; index += 1) {
    reply = turn(message, index);
    if (!asksQuestion(reply)) break;
    if (++questionTurns > (input.maxQuestionTurns ?? Infinity))
      throw new Error("Unexpected question turn: " + input.id + " phase " + input.phase);
    if (!pending.length) break;
    message = pending.shift()!;
  }
  return reply;
}

export function hostReply(host: string, result: {status:number|null;stdout:string;stderr:string}): string {
  if (result.status !== 0) throw Error(host+" exited "+result.status+"; no valid behavioural evidence.");
  const reply=result.stdout.trim();
  if (!reply) throw Error(host+" produced no user-facing reply.");
  return reply;
}
export function emit(reply: string): void {
  process.stdout.write(reply.endsWith("\n") ? reply : `${reply}\n`);
}
