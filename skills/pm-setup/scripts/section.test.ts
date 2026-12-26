import { expect,test } from "bun:test";
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { expectedBlock } from "./assess.ts";
import { inspectSection } from "./section.ts";

test("cheap gate detects current, stale and malformed managed rules without git",()=>{
  const root=mkdtempSync(join(tmpdir(),"pm-section-"));
  const reference=readFileSync(join(import.meta.dir,"../references/AGENTS-section.md"),"utf8");
  try {
    expect(inspectSection(root,reference).state).toBe("missing");
    const current=expectedBlock(reference,"custom");
    writeFileSync(join(root,"AGENTS.md"),"# Outside\n"+current);
    expect(inspectSection(root,reference).state).toBe("current");
    writeFileSync(join(root,"AGENTS.md"),current.replace("Explicit requests","Previous requests"));
    expect(inspectSection(root,reference).state).toBe("refresh");
    writeFileSync(join(root,"CLAUDE.md"),current);
    expect(inspectSection(root,reference).state).toBe("malformed");
  } finally { rmSync(root,{recursive:true,force:true}); }
});
