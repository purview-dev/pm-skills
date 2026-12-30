import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { expect, test } from "bun:test";

const root = join(import.meta.dir, "..");
const lint = (message: string) => spawnSync(process.execPath,
  [join(root, "node_modules/@commitlint/cli/cli.js")],
  { cwd: root, input: message, encoding: "utf8" });

test("the pinned local hook enforces the existing commit rules", () => {
  expect(lint("fix: preserve user state\n").status).toBe(0);
  expect(lint("fix: Preserve user state\n").status).not.toBe(0);
  expect(lint("preserve user state\n").status).not.toBe(0);
  expect(lint(`fix: preserve user state\n\n${"x".repeat(101)}\n`).status).not.toBe(0);
});
