// Read-only discovery routing; no Git or PM initialization needed.
import { existsSync, lstatSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, join, relative, resolve } from "node:path";

type Route = "new" | "unmanaged" | "standalone" | "managed" | "blocked";
export function inspectEntry(workspace: string, chosen?: string) {
  let root = resolve(workspace), bookRoot = chosen ?? "planning";
  const result = (route: Route, reason: string) => ({ route, root, bookRoot, reason });
  try {
    root = realpathSync(root);
    const declarations = new Set<string>();
    for (const file of ["AGENTS.md", "CLAUDE.md", ".claude/CLAUDE.md"]) {
      const parent = join(root, file.split("/")[0]);
      if (existsSync(parent) && lstatSync(parent).isSymbolicLink()) continue;
      const path = join(root, file);
      if (!existsSync(path) || !lstatSync(path).isFile()) continue;
      for (const match of readFileSync(path, "utf8").matchAll(/^- PM state directory: `([^`]+)`/gm)) {
        declarations.add(match[1].replace(/\\/g, "/").replace(/\/+$/, "").replace(/^\.\//, ""));
      }
    }
    if (declarations.size > 1) return result("blocked", "Conflicting configured PM roots.");
    const declared = [...declarations][0];
    bookRoot = (chosen ?? declared ?? "planning").replace(/\\/g, "/").replace(/\/+$/, "").replace(/^\.\//, "");
    if (declared && bookRoot !== declared) return result("blocked", "Selected root conflicts with configured PM root.");
    if (!bookRoot || isAbsolute(bookRoot) || /^[A-Za-z]:/.test(bookRoot) ||
        bookRoot.split("/").some(p => !p || [".", "..", ".git", ".agents", ".codex"].includes(p.toLowerCase()))) {
      return result("blocked", "Book root must be a safe workspace-relative directory.");
    }
    const dir = resolve(root, bookRoot);
    const rel = relative(root, dir);
    if (!rel || rel.startsWith("..") || isAbsolute(rel)) return result("blocked", "Book root escapes workspace.");
    let cursor = root;
    for (const part of bookRoot.split("/")) {
      cursor = join(cursor, part);
      const stat = lstatSync(cursor, { throwIfNoEntry: false });
      if (stat) {
        if (!stat.isDirectory() || stat.isSymbolicLink()) return result("blocked", "Book root is not an ordinary directory.");
      }
    }
    const entries = existsSync(dir) ? readdirSync(dir, { withFileTypes: true }) : [];
    const named = (name: string) => entries.find(e => e.name.toLowerCase() === name.toLowerCase());
    const config = named("config.md"), now = named("NOW.md");
    const index = named("SPECIFICATION.md"), areas = named("specification");
    if ([config, now, index, areas].some(e => e?.isSymbolicLink()) ||
        [config, now, index].some(e => e && !e.isFile()) || (areas && !areas.isDirectory())) {
      return result("blocked", "A canonical path is not an ordinary file or directory.");
    }
    if (areas && readdirSync(join(dir, areas.name), { withFileTypes: true }).some(e => e.isSymbolicLink())) {
      return result("blocked", "Specification contains linked paths; resolve before writing.");
    }
    if (Boolean(config) !== Boolean(now)) return result("blocked", "Incomplete PM state; assess migration/recovery without overwriting.");
    if (config && now) return result("managed", "Use managed ownership, upgrade and commit policy.");
    if (index && areas) {
      const knownBook = readdirSync(join(dir, areas.name), { withFileTypes: true }).some(e=>
        e.isFile() && e.name.endsWith(".md") && (e.name==="DISCOVERY.md" ||
          /^## PS-\d{3,} /m.test(readFileSync(join(dir,areas.name,e.name),"utf8"))));
      if (knownBook) return result("standalone", "Resume or revise the existing book after ownership and journal checks.");
    }
    if (entries.length) return result("blocked", "Existing planning material or incomplete book; inspect/import or agree a different root.");
    const contents = readdirSync(root).filter(e => e !== bookRoot.split("/")[0]);
    return contents.length ? result("unmanaged", "Inspect existing project evidence; create only the book.")
      : result("new", "Create only the book; Git is optional.");
  } catch (error) {
    return result("blocked", (error as Error).message);
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const get = (flag: string) => args.includes(flag) ? args[args.indexOf(flag) + 1] : undefined;
  const assessment = inspectEntry(get("--root") ?? ".", get("--pm-root"));
  console.log(JSON.stringify(assessment, null, 2));
  process.exitCode = assessment.route === "blocked" ? 1 : 0;
}
