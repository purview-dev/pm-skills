// Test helper: a scripted stand-in for the `gh` and `az` CLIs. Each call is
// answered by the first unused entry whose `match` accepts it, and recorded in
// `calls` as [cmd, ...args]. An unmatched call exits 127, like a missing
// command, so a test fails loudly on a call it did not expect.

import type { Runner } from "./landing.ts";

export interface FakeEntry {
  match: (cmd: string, args: string[]) => boolean;
  /** A function gets the call's args, for example to read a file the call names. */
  out?: string | ((args: string[]) => string);
  err?: string;
  status?: number;
  /** Side effect when the entry answers (for example push to stand in for a host merge). */
  then?: (args: string[]) => void;
  /** Answer every matching call, instead of once. */
  repeat?: boolean;
}

export type FakeRunner = Runner & { calls: string[][] };

export function fakeRunner(script: FakeEntry[]): FakeRunner {
  const used = new Set<number>();
  const calls: string[][] = [];
  const run = ((cmd: string, args: string[]) => {
    calls.push([cmd, ...args]);
    const index = script.findIndex((entry, i) => !used.has(i) && entry.match(cmd, args));
    if (index === -1) return { status: 127, stdout: "", stderr: `unexpected call: ${cmd} ${args.join(" ")}` };
    const entry = script[index];
    if (!entry.repeat) used.add(index);
    entry.then?.(args);
    const out = typeof entry.out === "function" ? entry.out(args) : (entry.out ?? "");
    return { status: entry.status ?? 0, stdout: out, stderr: entry.err ?? "" };
  }) as FakeRunner;
  run.calls = calls;
  return run;
}

/** Match a call whose argv starts with these words. */
export function starts(cmd: string, ...prefix: string[]): (c: string, args: string[]) => boolean {
  return (c, args) => c === cmd && prefix.every((word, i) => args[i] === word);
}
