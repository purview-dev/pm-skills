// Read, validate and update the user-editable settings in config.md without
// rewriting unrelated text, comments, Handoffs rows, BOM or line endings.
// Dependency-free: Node built-ins only.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, resolve } from "node:path";

export class ConfigError extends Error {}

export interface ConfigContext {
  defaultBranch: string;
}

interface SettingDef {
  key: string;
  section: string;
  label: string;
  default: (ctx: ConfigContext) => string;
  normalize: (value: string) => string;
  parse?: (raw: string) => string;
  format?: (value: string, ctx: ConfigContext) => string;
}

const choice = (key: string, allowed: readonly string[]) => (value: string) => {
  const normalized = value.trim().toLowerCase();
  if (!allowed.includes(normalized)) throw new ConfigError(`${key} "${value}" is not ${allowed.join(", ")}.`);
  return normalized;
};
const whole = (key: string) => (value: string) => {
  const normalized = value.trim();
  if (!/^\d+$/.test(normalized)) throw new ConfigError(`${key} "${value}" is not a whole number.`);
  return String(Number(normalized));
};
const days = (key: string) => (value: string) => {
  const match = /^(\d+)(?:\s*days?)?$/i.exec(value.trim());
  if (!match) throw new ConfigError(`${key} "${value}" is not "<n> days".`);
  return `${Number(match[1])} days`;
};
const minutes = (key: string) => (value: string) => {
  const match = /^(\d+)(?:\s*min(?:ute)?s?)?$/i.exec(value.trim());
  if (!match) throw new ConfigError(`${key} "${value}" is not "<n> minutes".`);
  return `${Number(match[1])} minutes`;
};
const firstBacktick = (raw: string) => /`([^`]*)`/.exec(raw)?.[1]?.trim() ?? raw.trim();

export const SETTINGS: readonly SettingDef[] = [
  {
    key: "maxNext", section: "Limits", label: "Max items in Next",
    default: () => "5", normalize: whole("Max items in Next"),
  },
  {
    key: "reviewCadence", section: "Limits", label: "Review cadence",
    default: () => "7 days", normalize: days("Review cadence"),
  },
  {
    key: "inboxThreshold", section: "Limits", label: "Inbox size that triggers a review prompt",
    default: () => "10", normalize: whole("Inbox size that triggers a review prompt"),
  },
  {
    key: "blockedStale", section: "Limits", label: "Blocked item is stale after",
    default: () => "14 days", normalize: days("Blocked item is stale after"),
  },
  {
    key: "boardDoneDays", section: "Limits", label: "Board shows items done in the last",
    default: () => "14 days", normalize: days("Board shows items done in the last"),
  },
  {
    key: "branchPattern", section: "Limits", label: "Branch name pattern",
    default: () => "feat/<id>-<slug>",
    normalize: (value) => {
      const pattern = value.trim().replace(/^`|`$/g, "");
      if (!pattern || !pattern.includes("<id>") || /[`\r\n]/.test(pattern)) {
        throw new ConfigError(`Branch name pattern "${value}" is a backticked pattern containing <id>, for example feat/<id>-<slug>.`);
      }
      return pattern;
    },
    parse: firstBacktick,
    format: (value, ctx) => value === "feat/<id>-<slug>"
      ? "`feat/<id>-<slug>` (example: `feat/r-007-tenant-billing`)"
      : `\`${value}\``,
  },
  {
    key: "pmStateCommit", section: "Commits", label: "PM state commit",
    default: () => "always", normalize: choice("PM state commit", ["always", "ask", "never"]),
  },
  {
    key: "pmBranch", section: "Commits", label: "PM branch",
    default: (ctx) => ctx.defaultBranch,
    normalize: (value) => {
      const branch = value.trim().replace(/^`|`$/g, "");
      if (!branch || /\s/.test(branch)) throw new ConfigError(`PM branch "${value}" is not a branch name.`);
      return branch;
    },
    parse: (raw) => raw.trim().replace(/^`|`$/g, ""),
  },
  {
    key: "exportOnCommit", section: "Commits", label: "Export on commit",
    default: () => "targeted", normalize: choice("Export on commit", ["always", "if present", "targeted", "never"]),
  },
  {
    key: "mode", section: "Interaction", label: "Mode",
    default: () => "hybrid", normalize: choice("Mode", ["manual", "hybrid", "autonomous"]),
  },
  {
    key: "landingHost", section: "Landing", label: "Host",
    default: () => "auto", normalize: choice("Host", ["auto", "github", "azure-devops"]),
  },
  {
    key: "landingMerge", section: "Landing", label: "Merge",
    default: () => "manual", normalize: choice("Merge", ["manual", "auto"]),
  },
  {
    key: "landingMergeMethod", section: "Landing", label: "Merge method",
    default: () => "squash", normalize: choice("Merge method", ["squash", "merge", "rebase"]),
  },
  {
    key: "landingCheckTimeout", section: "Landing", label: "Check timeout",
    default: () => "30 minutes", normalize: minutes("Check timeout"),
  },
  {
    key: "landingFixAttempts", section: "Landing", label: "Fix attempts",
    default: () => "2", normalize: whole("Fix attempts"),
  },
] as const;

const ORDER = ["Location", "Install", "Handoffs", "Limits", "Commits", "Interaction", "Landing", "Last review"];
const byKey = new Map(SETTINGS.map((setting) => [setting.key, setting]));
const esc = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const DEFAULT_HANDOFFS = [
  "| Stage | Skill | Output location |",
  "| --- | --- | --- |",
  "| design | `pm-design` | `docs/specs/` |",
  "| plan | `pm-plan` | `docs/plans/` |",
  "| execute | `pm-execute` | Checkboxes in the plan file |",
  "| execute-fallback | `pm-execute` | Checkboxes in the plan file |",
  "| finish | `pm-ship` (`land`) | Pull request merged and `main` synced, with the completion record |",
] as const;

function eolOf(text: string) {
  const bom = text.startsWith("\uFEFF") ? "\uFEFF" : "";
  const body = bom ? text.slice(1) : text;
  const eol = body.includes("\r\n") ? "\r\n" : "\n";
  return { bom, eol, body };
}
function norm(text: string) {
  const { bom, eol, body } = eolOf(text);
  return { bom, eol, lines: body.replace(/\r\n/g, "\n").split("\n") };
}
function restore(bom: string, eol: string, lines: string[]) {
  let text = lines.join("\n");
  if (eol !== "\n") text = text.replace(/\n/g, eol);
  return bom + text;
}

function heading(lines: string[], name: string) {
  return lines.findIndex((line) => new RegExp(`^##\\s+${esc(name)}\\s*$`, "i").test(line));
}
function sectionEnd(lines: string[], start: number) {
  let end = start + 1;
  while (end < lines.length && !/^##\s+/.test(lines[end]!)) end++;
  return end;
}
function fieldLine(lines: string[], section: number, end: number, label: string) {
  const re = new RegExp(`^-\\s+${esc(label)}:\\s*(.*)$`, "i");
  for (let i = section + 1; i < end; i++) {
    const match = re.exec(lines[i]!);
    if (match) return { index: i, raw: match[1]!.trim() };
  }
  return null;
}

function formatValue(setting: SettingDef, value: string, ctx: ConfigContext) {
  return setting.format ? setting.format(value, ctx) : value;
}

function insertSection(lines: string[], name: string, bullets: string[]) {
  const laterNames = ORDER.slice(ORDER.indexOf(name) + 1);
  let before = -1;
  for (const later of laterNames) {
    const at = heading(lines, later);
    if (at >= 0) { before = at; break; }
  }
  if (before >= 0) {
    lines.splice(before, 0, `## ${name}`, "", ...bullets, "");
    return;
  }
  const trailing = lines.length > 0 && lines[lines.length - 1] === "";
  const body = trailing ? lines.slice(0, -1) : [...lines];
  while (body.length && body[body.length - 1]!.trim() === "") body.pop();
  if (body.length) body.push("");
  body.push(`## ${name}`, "", ...bullets);
  lines.splice(0, lines.length, ...body, ...(trailing ? [""] : []));
}

function setScalar(lines: string[], setting: SettingDef, value: string, ctx: ConfigContext) {
  let start = heading(lines, setting.section);
  const formatted = formatValue(setting, value, ctx);
  const bullet = `- ${setting.label}: ${formatted}`;
  if (start < 0) {
    insertSection(lines, setting.section, [bullet]);
    return;
  }
  let end = sectionEnd(lines, start);
  const existing = fieldLine(lines, start, end, setting.label);
  if (existing) {
    lines[existing.index] = bullet;
    return;
  }
  let lastContent = -1;
  for (let i = start + 1; i < end; i++) if (lines[i]!.trim() !== "") lastContent = i;
  if (lastContent < 0) {
    if (lines[start + 1] !== undefined && lines[start + 1]!.trim() === "") {
      lines.splice(start + 2, 0, bullet);
    } else {
      lines.splice(start + 1, 0, "", bullet);
    }
    return;
  }
  lines.splice(lastContent + 1, 0, bullet);
}

export function detectDefaultBranch(root: string): string {
  const run = (args: string[]) => spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  const origin = run(["symbolic-ref", "--short", "refs/remotes/origin/HEAD"]);
  if (origin.status === 0) {
    const branch = origin.stdout.trim().replace(/^origin\//, "");
    if (branch) return branch;
  }
  for (const branch of ["main", "master"]) {
    if (run(["show-ref", "--verify", "--quiet", `refs/heads/${branch}`]).status === 0) return branch;
  }
  const current = run(["branch", "--show-current"]);
  if (current.status === 0 && current.stdout.trim()) return current.stdout.trim();
  return "main";
}

export function handoffRows(lines: string[]): string[][] {
  const start = heading(lines, "Handoffs");
  if (start < 0) return [];
  const end = sectionEnd(lines, start);
  const rows: string[][] = [];
  for (let i = start + 1; i < end; i++) {
    const line = lines[i]!.trim();
    if (!line.startsWith("|")) continue;
    const cells = line.slice(1, line.endsWith("|") ? -1 : undefined).split("|").map((cell) => cell.trim());
    if (cells.every((cell) => /^:?-+:?$/.test(cell))) continue;
    if (cells[0] === "Stage") continue;
    rows.push(cells);
  }
  return rows;
}

function defaultHandoffCells() {
  return DEFAULT_HANDOFFS.slice(2).map((line) => line.slice(1, -1).split("|").map((cell) => cell.trim()));
}
export function handoffsState(lines: string[]): "native" | "custom" | "missing" {
  const rows = handoffRows(lines);
  if (rows.length === 0) return "missing";
  const expected = defaultHandoffCells();
  if (rows.length !== expected.length) return "custom";
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const want = expected[i]!;
    if (row.length !== 3 || row[0] !== want[0] || row[1] !== want[1] || row[2] !== want[2]) return "custom";
  }
  return "native";
}

function resetHandoffsLines(lines: string[]): boolean {
  const start = heading(lines, "Handoffs");
  if (start < 0) {
    insertSection(lines, "Handoffs", [...DEFAULT_HANDOFFS]);
    return true;
  }
  const end = sectionEnd(lines, start);
  let tableStart = -1;
  let tableEnd = -1;
  for (let i = start + 1; i < end; i++) {
    if (lines[i]!.trim().startsWith("|")) {
      if (tableStart < 0) tableStart = i;
      tableEnd = i + 1;
    } else if (tableStart >= 0) break;
  }
  if (tableStart < 0) {
    let lastContent = start;
    for (let i = start + 1; i < end; i++) if (lines[i]!.trim() !== "") lastContent = i;
    lines.splice(lastContent + 1, 0, "", ...DEFAULT_HANDOFFS);
    return true;
  }
  const before = lines.slice(tableStart, tableEnd).join("\n");
  const after = DEFAULT_HANDOFFS.join("\n");
  lines.splice(tableStart, tableEnd - tableStart, ...DEFAULT_HANDOFFS);
  return before !== after;
}

export interface SettingReport {
  value: string;
  default: string;
  present: boolean;
  isDefault: boolean;
  section: string;
  label: string;
}
export interface ConfigReport {
  settings: Record<string, SettingReport>;
  missing: string[];
  invalid: Array<{ key: string; value: string; error: string }>;
  repairKeys: string[];
  complete: boolean;
  handoffs: { state: "native" | "custom" | "missing"; rows: string[][] };
  allDefault: boolean;
}

export function showConfig(configText: string, ctx: ConfigContext): ConfigReport {
  const { lines } = norm(configText);
  const settings: Record<string, SettingReport> = {};
  const missing: string[] = [];
  const invalid: ConfigReport["invalid"] = [];
  let allDefault = true;
  for (const setting of SETTINGS) {
    const start = heading(lines, setting.section);
    const found = start < 0 ? null : fieldLine(lines, start, sectionEnd(lines, start), setting.label);
    const fallback = setting.default(ctx);
    const raw = found ? (setting.parse ? setting.parse(found.raw) : found.raw) : null;
    let value = fallback;
    if (found) {
      try {
        value = setting.normalize(raw ?? "");
      } catch (error) {
        invalid.push({ key: setting.key, value: raw ?? "", error: (error as Error).message });
        value = raw ?? "";
      }
    } else {
      missing.push(setting.key);
    }
    const isDefault = found ? !invalid.some((entry) => entry.key === setting.key) && value === fallback : true;
    if (!isDefault) allDefault = false;
    settings[setting.key] = { value, default: fallback, present: Boolean(found), isDefault, section: setting.section, label: setting.label };
  }
  const rows = handoffRows(lines);
  const state = handoffsState(lines);
  if (state !== "native") allDefault = false;
  return {
    settings,
    missing,
    invalid,
    repairKeys: [...missing, ...invalid.map(entry => entry.key), ...(state === "missing" ? ["handoffs"] : [])],
    complete: missing.length === 0 && invalid.length === 0 && state !== "missing",
    handoffs: { state, rows },
    allDefault,
  };
}

export interface ApplyResult {
  text: string;
  changed: string[];
}

export function applyConfig(configText: string, changes: Record<string, string | null>, ctx: ConfigContext): ApplyResult {
  const { bom, eol, lines } = norm(configText);
  const changed: string[] = [];
  let handoffsReset = false;
  for (const [key, input] of Object.entries(changes)) {
    if (key === "handoffs") {
      if (input !== null) throw new ConfigError("Only resetting handoffs to default is supported by the script; edit custom rows in the Handoffs table.");
      if (resetHandoffsLines(lines)) handoffsReset = true;
      continue;
    }
    const setting = byKey.get(key);
    if (!setting) throw new ConfigError(`Unknown setting "${key}". Known settings: ${SETTINGS.map((item) => item.key).join(", ")}, handoffs.`);
    const value = input === null ? setting.default(ctx) : setting.normalize(input);
    const start = heading(lines, setting.section);
    const found = start < 0 ? null : fieldLine(lines, start, sectionEnd(lines, start), setting.label);
    const before = found ? (setting.parse ? setting.parse(found.raw) : found.raw) : null;
    let beforeValue: string | null = null;
    if (before !== null) {
      try { beforeValue = setting.normalize(before); } catch { beforeValue = `!invalid:${before}`; }
    }
    if (beforeValue !== value) {
      setScalar(lines, setting, value, ctx);
      changed.push(key);
    }
  }
  if (handoffsReset) changed.push("handoffs");
  return { text: restore(bom, eol, lines), changed };
}

export function resetAll(configText: string, ctx: ConfigContext): ApplyResult {
  const changes: Record<string, null> = { handoffs: null };
  for (const setting of SETTINGS) changes[setting.key] = null;
  return applyConfig(configText, changes, ctx);
}

function parseArgs(args: string[]) {
  const flags: { positional: string[]; sets: [string, string | null][]; root: string; pmRoot: string; format: string; defaultBranch?: string } = {
    positional: [], sets: [], root: ".", pmRoot: "planning", format: "json",
  };
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (arg === "--root") flags.root = args[++i] ?? ".";
    else if (arg === "--pm-root") flags.pmRoot = args[++i] ?? "planning";
    else if (arg === "--format") flags.format = args[++i] ?? "json";
    else if (arg === "--default-branch") flags.defaultBranch = args[++i];
    else if (arg === "--set") {
      const pair = args[++i] ?? "";
      const at = pair.indexOf("=");
      if (at <= 0) throw new ConfigError(`--set needs key=value, got "${pair}".`);
      flags.sets.push([pair.slice(0, at), pair.slice(at + 1)]);
    } else if (arg === "--reset") {
      flags.sets.push([args[++i] ?? "", null]);
    } else if (arg.startsWith("-")) throw new ConfigError(`Unknown option ${arg}.`);
    else flags.positional.push(arg);
  }
  return flags;
}

if (import.meta.main) {
  try {
    const flags = parseArgs(process.argv.slice(2));
    const root = resolve(flags.root);
    const file = join(root, flags.pmRoot, "config.md");
    const ctx: ConfigContext = { defaultBranch: flags.defaultBranch ?? detectDefaultBranch(root) };
    const command = flags.positional[0] ?? "show";
    if (command === "show") {
      if (!existsSync(file)) {
        console.error(`No config.md at ${join(flags.pmRoot, "config.md")}.`);
        process.exit(2);
      }
      const report = showConfig(readFileSync(file, "utf8"), ctx);
      if (flags.format === "text") {
        for (const [key, setting] of Object.entries(report.settings)) {
          console.log(`${key}: ${setting.value}${setting.present ? "" : " (default, missing)"}${setting.isDefault ? "" : ` (default ${setting.default})`}`);
        }
        console.log(`handoffs: ${report.handoffs.state}`);
      } else {
        console.log(JSON.stringify(report, null, 2));
      }
    } else if (command === "apply") {
      if (flags.sets.length === 0) throw new ConfigError("Nothing to change: pass --set key=value or --reset key.");
      if (!existsSync(file)) throw new ConfigError(`No config.md at ${join(flags.pmRoot, "config.md")}.`);
      const changes: Record<string, string | null> = {};
      for (const [key, value] of flags.sets) changes[key] = value;
      const result = applyConfig(readFileSync(file, "utf8"), changes, ctx);
      if (result.changed.length) writeFileSync(file, result.text);
      console.log(JSON.stringify({ changed: result.changed, written: result.changed.length > 0 }, null, 2));
    } else if (command === "reset-all") {
      if (!existsSync(file)) throw new ConfigError(`No config.md at ${join(flags.pmRoot, "config.md")}.`);
      const result = resetAll(readFileSync(file, "utf8"), ctx);
      if (result.changed.length) writeFileSync(file, result.text);
      console.log(JSON.stringify({ changed: result.changed, written: result.changed.length > 0 }, null, 2));
    } else {
      throw new ConfigError("Usage: config.ts show|apply|reset-all [--root DIR] [--pm-root DIR] [--set key=value]... [--reset key]... [--format json|text]");
    }
  } catch (error) {
    console.error(`config: ${(error as Error).message}`);
    process.exit(2);
  }
}
