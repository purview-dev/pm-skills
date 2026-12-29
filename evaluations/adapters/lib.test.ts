import { expect, test } from "bun:test";
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { asksQuestion, converse, hostReply, installSkills, type AdapterInput } from "./lib.ts";

const input = (answers: string[]): AdapterInput => ({
  id: "unit",
  phase: 1,
  freshContext: true,
  prompt: "Start.",
  answers,
  skills: join(import.meta.dir,"../../skills"),
  repo: join(tmpdir(), "unused"),
});

test("an agent's plain-language question is answered, a final report is not", () => {
  expect(asksQuestion("Which period replaces 30 days?\n\n- 7 days (recommended)\n- 14 days")).toBe(true);
  expect(asksQuestion("Strategy updated. R-030 remains paused.")).toBe(false);
  expect(asksQuestion("")).toBe(false);
});

test("a plain-language request for the answer is answered too", () => {
  // Observed in standalone discovery runs: the agent asked without a question
  // mark, in three different phrasings, and stopped for the answer.
  expect(
    asksQuestion(
      "Discovery is paused at Q-001, \"Who owns donated seeds?\" The answer was not applied because this run could not collect a response.\n\nThe saved choices are: library owns accepted donations (recommended), donor retains ownership in trust, or ownership agreed per donation.",
    ),
  ).toBe(true);
  expect(asksQuestion("Once you answer, I will record and apply it, then pause discovery.")).toBe(true);
  expect(
    asksQuestion(
      "Discovery is paused in `planning/specification/DISCOVERY.md`. The question tool could not collect an answer in this run.\n\nWhen you resume, answer the pending seed-ownership question; then I can record and apply it.",
    ),
  ).toBe(true);
  expect(asksQuestion("Verification failed. R-030 remains active at execute; nothing else was changed.")).toBe(false);
  expect(asksQuestion("## Now\n\n- Item: R-030 Studio preview\n- Stage: execute")).toBe(false);
});

test("a question with a follow-up sentence is still a question", () => {
  // Observed: the agent asked, then told the user what to include, so the
  // question mark was not at the end of the line.
  expect(
    asksQuestion(
      "The journal validates with station 2's question pending.\n\nWhat is station 2's maximum capacity? Please include the number and unit (for example, reservation slots, people, or items).\n\n- Fixed limit: give the number and unit.\n- Not decided yet.",
    ),
  ).toBe(true);
  // A code span is not a question to the user.
  expect(asksQuestion("Recorded `Q-001?` in the journal and paused.")).toBe(false);
});

test("answers are fed one per question and the last reply is returned", () => {
  const asked: string[] = [];
  const reply = converse(input(["Seven days.", "Pause here."]), (message) => {
    asked.push(message);
    return asked.length === 1
      ? "Which period replaces 30 days?"
      : asked.length === 2
        ? "Should exports also be audited?"
        : "Paused. Nothing else was changed.";
  });
  expect(asked).toEqual(["Start.", "Seven days.", "Pause here."]);
  expect(reply).toBe("Paused. Nothing else was changed.");
});

test("an answered question does not consume another answer after the agent stops asking", () => {
  const asked: string[] = [];
  converse(input(["Seven days.", "Unused."]), (message) => {
    asked.push(message);
    return "Recorded PS-001 and paused.";
  });
  expect(asked).toEqual(["Start."]);
});

test("installing skills leaves a Git fixture's working tree clean", () => {
  const repo = mkdtempSync(join(tmpdir(), "pm-eval-unit-"));
  const skills = mkdtempSync(join(tmpdir(), "pm-eval-skills-"));
  try {
    spawnSync("git", ["init", "-b", "main", "-q"], { cwd: repo });
    spawnSync("git", ["config", "user.name", "pm-eval"], { cwd: repo });
    spawnSync("git", ["config", "user.email", "pm-eval@example.invalid"], { cwd: repo });
    writeFileSync(join(repo, "README.md"), "# Fixture\n");
    spawnSync("git", ["add", "."], { cwd: repo });
    spawnSync("git", ["commit", "-qm", "fixture"], { cwd: repo });
    mkdirSync(join(skills, "pm-unit"), { recursive: true });
    writeFileSync(join(skills, "pm-unit", "SKILL.md"), "# pm-unit\n");
    const fixture = { ...input([]), repo, skills };
    const installed = installSkills(fixture, [".agents/skills"]);
    expect(installed).toContain(".agents/skills/pm-unit");
    expect(existsSync(join(repo, ".agents/skills/pm-unit/SKILL.md"))).toBe(true);
    const status = spawnSync("git", ["status", "--porcelain"], { cwd: repo, encoding: "utf8" }).stdout.trim();
    expect(status).toBe("");
    expect(readFileSync(join(repo, ".git/info/exclude"), "utf8")).toContain(".agents/");
  } finally {
    rmSync(repo, { recursive: true, force: true });
    rmSync(skills, { recursive: true, force: true });
  }
});

test("zero-question and bounded-question workflows reject unexpected asks",()=>{
  expect(converse({...input([]),maxQuestionTurns:0},()=> "Verified and done.")).toBe("Verified and done.");
  expect(()=>converse({...input([]),maxQuestionTurns:0},()=> "Should I do it?")).toThrow(/Unexpected question turn/);
  expect(()=>converse({...input(["Already agreed"]),maxQuestionTurns:1},()=> "Do you agree?")).toThrow(/Unexpected question turn/);
});

test("failed host process output cannot be accepted as behavioural completion",()=>{
  expect(hostReply("host",{status:0,stdout:"Done",stderr:""})).toBe("Done");
  expect(()=>hostReply("host",{status:1,stdout:"All done.",stderr:"connection failed"})).toThrow(/no valid behavioural evidence/);
  expect(()=>hostReply("host",{status:0,stdout:"",stderr:""})).toThrow(/no user-facing reply/);
});
