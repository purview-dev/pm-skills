import { expect,test } from "bun:test";
import { mkdtempSync,readFileSync,writeFileSync,rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { expectedBlock } from "./assess.ts";
import { applySection, inspectSection } from "./section.ts";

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

test("a stale managed block is refreshed in place, and the user's lines stay byte for byte",()=>{
  const root=mkdtempSync(join(tmpdir(),"pm-section-apply-"));
  const reference=readFileSync(join(import.meta.dir,"../references/AGENTS-section.md"),"utf8");
  try {
    const current=expectedBlock(reference,"planning");
    const outside="# User instructions\n\nKeep this paragraph exactly.\n\n- [ ] a user task\n";
    writeFileSync(join(root,"AGENTS.md"),outside+current.replace("Explicit requests approve that scoped step.","Previous setup wording;")+"\n\n## After the markers\n\nUser text after.\n");
    const result=applySection(root,reference);
    expect(result.state).toBe("refreshed");
    expect(result.written).toBe(true);
    const written=readFileSync(join(root,"AGENTS.md"),"utf8");
    expect(written.startsWith(outside)).toBe(true);
    expect(written.endsWith("\n\n## After the markers\n\nUser text after.\n")).toBe(true);
    expect(written).toContain("Explicit requests approve that scoped step.");
    expect(written).not.toContain("Previous setup wording;");
    expect(inspectSection(root,reference).state).toBe("current");
    // A second run changes nothing and reports current.
    expect(applySection(root,reference)).toMatchObject({state:"current",written:false});
  } finally { rmSync(root,{recursive:true,force:true}); }
});

test("a refresh keeps CRLF line endings, the BOM and a custom PM root",()=>{
  const root=mkdtempSync(join(tmpdir(),"pm-section-crlf-"));
  const reference=readFileSync(join(import.meta.dir,"../references/AGENTS-section.md"),"utf8");
  try {
    const current=expectedBlock(reference,"docs/planning");
    const stale=current.replace("Dispatch authorised handoffs yourself; ","");
    writeFileSync(join(root,"AGENTS.md"),"\uFEFF# Mine\r\n\r\n"+stale.replace(/\n/g,"\r\n")+"\r\n");
    expect(applySection(root,reference).state).toBe("refreshed");
    const written=readFileSync(join(root,"AGENTS.md"),"utf8");
    expect(written.startsWith("\uFEFF# Mine\r\n\r\n")).toBe(true);
    expect(written.replace(/\r\n/g,"")).not.toContain("\n");
    expect(written).toContain("- PM state directory: `docs/planning/`");
    expect(written).toContain("Dispatch authorised handoffs yourself;");
  } finally { rmSync(root,{recursive:true,force:true}); }
});
