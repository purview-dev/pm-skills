// Cheap read-only managed-section drift check for normal workflow entry.
import { lstatSync, readFileSync } from "node:fs";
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

if(import.meta.main) {
  const args=process.argv.slice(2), pos=args.indexOf("--root");
  const root=resolve(pos<0?".":args[pos+1]);
  const result=inspectSection(root,readFileSync(join(import.meta.dir,"../references/AGENTS-section.md"),"utf8"));
  console.log(JSON.stringify(result));
  process.exitCode=result.state==="current"?0:1;
}
