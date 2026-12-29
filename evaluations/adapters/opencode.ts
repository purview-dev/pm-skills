#!/usr/bin/env bun
// Behavioural evaluation adapter for the OpenCode host (https://opencode.ai).
// OpenCode loads project skills from `.agents/skills/` (and `.claude/skills/`)
// and reads the repository's `AGENTS.md`; it has no interactive question tool
// in `run` mode, so questions arrive as plain text and are answered in turn.
//
//   PM_EVAL_OPENCODE_MODEL  provider/model for the run (default below)
//   PM_EVAL_OPENCODE_BIN    host executable (default `opencode`)
import { randomUUID } from "node:crypto";
import { converse, emit, hostReply, installSkills, readInput, record, runHost } from "./lib.ts";

const input = readInput();
const model = process.env.PM_EVAL_OPENCODE_MODEL ?? "opencode-go/gpt-6-luna";
const binary = process.env.PM_EVAL_OPENCODE_BIN ?? "opencode";

installSkills(input, [".agents/skills", ".claude/skills"]);

const session = `ses_${randomUUID().replaceAll("-", "")}`;
const reply = converse(input, (message, index) => {
  const result = runHost(binary, ["run", "--model", model, "--auto", "--session", session], {
    cwd: input.repo,
    input: message,
  });
  record(input, index + 1, message, result.stdout, result.stderr);
  return hostReply("opencode",result);
});

emit(reply);
