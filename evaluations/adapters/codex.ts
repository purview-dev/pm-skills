#!/usr/bin/env bun
// Behavioural evaluation adapter for the Codex CLI host.
// Codex loads skills from `$CODEX_HOME/skills/` and lists them in the session
// prompt. The adapter gives every fixture its own CODEX_HOME (outside the
// fixture, so repository state is untouched), copying the user's authorised
// provider credentials into it, and resumes the same session for each answer.
//
//   PM_EVAL_CODEX_MODEL  model name for the run (default below)
//   PM_EVAL_CODEX_BIN    host executable (default `codex`)
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { converse, emit, installSkills, readInput, record, runHost, skillNames } from "./lib.ts";

const input = readInput();
const model = process.env.PM_EVAL_CODEX_MODEL ?? "gpt-5.6-sol";
const binary = process.env.PM_EVAL_CODEX_BIN ?? "codex";
const sourceHome = process.env.CODEX_HOME ?? join(homedir(), ".codex");

const home = mkdtempSync(join(tmpdir(), "pm-eval-codex-"));
const auth = join(sourceHome, "auth.json");
if (!existsSync(auth)) {
  process.stderr.write(`codex credentials not found at ${auth}\n`);
  process.exit(2);
}
cpSync(auth, join(home, "auth.json"));
mkdirSync(join(home, "skills"), { recursive: true });
for (const name of skillNames(input.skills)) {
  cpSync(join(input.skills, name), join(home, "skills", name), { recursive: true });
}
installSkills(input, [".agents/skills"]);

const flags = ["--ignore-user-config", "--skip-git-repo-check", "--dangerously-bypass-approvals-and-sandbox", "--model", model];
let session: string | undefined;

try {
  const reply = converse(input, (message, index) => {
    const args = session
      ? ["exec", "resume", session, ...flags]
      : ["exec", ...flags];
    const result = runHost(binary, args, { cwd: input.repo, input: message, env: { CODEX_HOME: home } });
    record(input, index + 1, message, result.stdout, result.stderr);
    session ??= /session id: ([0-9a-fA-F-]+)/.exec(result.stderr)?.[1];
    const text = result.stdout.trim();
    if (result.status !== 0 && !text) {
      process.stderr.write(`codex exited ${result.status}\n${result.stderr}\n`);
    }
    return text;
  });
  if (!reply) {
    process.stderr.write("codex produced no user-facing reply\n");
    process.exit(1);
  }
  emit(reply);
} finally {
  rmSync(home, { recursive: true, force: true });
}
