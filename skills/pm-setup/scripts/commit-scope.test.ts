import { expect,test } from "bun:test";
import { mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";

test("literal owned-path PM commit preserves staged and unstaged unrelated files",()=>{
  const root=mkdtempSync(join(tmpdir(),"pm-owned-commit-"));
  const git=(...args:string[])=>execFileSync("git",["-C",root,...args],{encoding:"utf8"}).trim();
  const put=(p:string,v:string)=>writeFileSync(join(root,p),v);
  try {
    git("init","-q","-b","main");
    git("config","user.name","Test");
    git("config","user.email","test@example.invalid");
    git("config","commit.gpgsign","false");
    mkdirSync(join(root,"planning"));
    put("skills-lock.json","original");
    put("planning/foreign.md","original");
    put("planning/owned[1].md","original");
    git("add","."); git("commit","-qm","fixture");
    put("skills-lock.json","unrelated staged");
    git("add","skills-lock.json");
    put("skills-lock.json","unrelated unstaged");
    put("planning/foreign.md","foreign PM change");
    put("planning/owned[1].md","new checkpoint");
    const staged=git("show",":skills-lock.json");
    git("--literal-pathspecs","add","-A","--","planning/owned[1].md");
    git("--literal-pathspecs","commit","--only","-m","docs(pm): checkpoint","--","planning/owned[1].md");
    expect(git("diff-tree","--no-commit-id","--name-only","-r","HEAD")).toBe("planning/owned[1].md");
    expect(git("show",":skills-lock.json")).toBe(staged);
    expect(git("show","HEAD:skills-lock.json")).toBe("original");
    expect(readFileSync(join(root,"skills-lock.json"),"utf8")).toBe("unrelated unstaged");
    expect(readFileSync(join(root,"planning/foreign.md"),"utf8")).toBe("foreign PM change");
    expect(git("show","HEAD:planning/foreign.md")).toBe("original");
  } finally { rmSync(root,{recursive:true,force:true}); }
});
