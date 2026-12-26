// Cheap read-only managed-section drift check for normal workflow entry, plus
// the deterministic refresh: replacing the block between the markers, and only
// that block, so no agent has to decide whether a stale managed line is a user
// edit (migration.md: it is not).
import { lstatSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { managedBlock, sectionState } from "./assess.ts";

export function inspectSection(root:string, reference:string) {
  const blocks:{path:string;text:string}[]=[];
  for (const path of ["AGENTS.md","CLAUDE.md",".claude/CLAUDE.md"]) {
    const file=join(root,path);
    const parent=path.includes("/")?lstatSync(join(root,".claude"),{throwIfNoEntry:false}):undefined;
    if (parent?.isSymbolicLink()) return {state:"malformed",path};
    const stat=lstatSync(file,{throwIfNoEntry:false});
    if (!stat) continue;
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size>2*1024*1024) return {state:"malformed",path};
    const text=readFileSync(file,"utf8");
    const starts=[...text.matchAll(/<!-- pm-skills:start(?: version=\d+)?\s*-->/g)];
    const ends=[...text.matchAll(/<!-- pm-skills:end\s*-->/g)];
    if (starts.length!==ends.length || starts.length>1 || (starts.length && starts[0].index!>ends[0].index!)) return {state:"malformed",path};
    if (starts.length) blocks.push({path,text});
  }
  if (blocks.length!==1) return {state:blocks.length?"malformed":"missing",path:null};
  const block=blocks[0], managed=managedBlock(block.text)!;
  const pmRoot=/^- PM state directory:\s*`([^`]+)`/m.exec(managed)?.[1];
  if (!pmRoot) return {state:"malformed",path:block.path};
  return {state:sectionState(block.text,reference,pmRoot),path:block.path};
}

const MARKERS = /<!-- pm-skills:start(?: version=\d+)?\s*-->[\s\S]*?<!-- pm-skills:end\s*-->/;

// Write the reference managed block in place of the installed one. Everything
// outside the markers, the file's line endings and its BOM stay byte for byte.
export function applySection(root: string, reference: string) {
  const blocks: {path: string; text: string}[] = [];
  for (const path of ["AGENTS.md", "CLAUDE.md", ".claude/CLAUDE.md"]) {
    const stat = lstatSync(join(root, path), {throwIfNoEntry: false});
    if (!stat || !stat.isFile() || stat.isSymbolicLink()) continue;
    const text = readFileSync(join(root, path), "utf8");
    const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
    const starts = [...normalized.matchAll(/<!-- pm-skills:start(?: version=\d+)?\s*-->/g)];
    const ends = [...normalized.matchAll(/<!-- pm-skills:end\s*-->/g)];
    if (starts.length !== ends.length || starts.length > 1 || (starts.length && starts[0].index! > ends[0].index!)) {
      return {state: "malformed", path, written: false};
    }
    if (starts.length) blocks.push({path, text});
  }
  if (blocks.length !== 1) return {state: blocks.length ? "malformed" : "missing", path: null, written: false};
  const {path, text} = blocks[0]!;
  const current = managedBlock(text);
  const pmRoot = /^- PM state directory:\s*`([^`]+)`/m.exec(current ?? "")?.[1];
  if (!current || !pmRoot) return {state: "malformed", path, written: false};
  const state = sectionState(text, reference, pmRoot);
  const expected = referenceBlock(reference, pmRoot);
  if (state === "current" || current === expected) return {state: "current", path, written: false};
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const bom = text.startsWith("\uFEFF") ? "\uFEFF" : "";
  const body = (bom ? text.slice(1) : text).replace(/\r\n/g, "\n");
  const next = body.replace(MARKERS, () => expected).replace(/\n/g, eol);
  if (next === text) return {state: "current", path, written: false};
  writeFileSync(join(root, path), `${bom}${next}`);
  return {state: "refreshed", path, written: true, from: state};
}

function referenceBlock(reference: string, pmRoot: string) {
  const block = managedBlock(reference);
  if (!block) throw Error("Shipped managed section missing");
  return block
    .replace(/<!-- pm-skills:start(?: version=\d+)?\s*-->/, "<!-- pm-skills:start -->")
    .replace(/^- PM state directory: `[^`]+`$/m, () => `- PM state directory: \`${pmRoot.replace(/\/+$/, "")}/\``);
}

if(import.meta.main) {
  const args=process.argv.slice(2), pos=args.indexOf("--root");
  const root=resolve(pos<0?".":args[pos+1]);
  const reference=readFileSync(join(import.meta.dir,"../references/AGENTS-section.md"),"utf8");
  if (args.includes("apply")) {
    const result=applySection(root,reference);
    console.log(JSON.stringify(result));
    process.exitCode=result.state==="current"||result.state==="refreshed"?0:1;
  } else {
    const result=inspectSection(root,reference);
    console.log(JSON.stringify(result));
    process.exitCode=result.state==="current"?0:1;
  }
}
