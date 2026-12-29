import { expect, test } from "bun:test";
import { JOURNAL, committedJournal, findDecision, newQuestionErrors, validateJournal } from "./journal.ts";
import { parseProduct } from "../../pm-docs/references/pm-export/scripts/product.ts";
import { checkSpecification } from "../../pm-docs/references/pm-lint/scripts/specification.ts";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const render=(events:unknown[])=>"# Discovery journal\n\n```jsonl\n"+events.map(e=>JSON.stringify(e)).join("\n")+"\n```\n";
const q=(id:string,area="ownership",text="Who owns the content?")=>({type:"question",id,area,text,options:[{key:"A",label:"Platform"},{key:"B",label:"Creator"},{key:"C",label:"Context-dependent"}],recommended:"C"});
const a=(id:string,text="C, except licensed content; export is core.")=>({type:"answer",id,text});
const applied=(id:string,requirements=["PS-001"])=>({type:"applied",id,requirements,disposition:"agreed",reason:"Recorded canonical wording and caveat."});
function files(rows:unknown[], pending?:{id:string;text:string}) {
  return new Map([
    ["SPECIFICATION.md","# Product\n\n[Ownership](specification/ownership.md)\n"],
    ["specification/ownership.md","# Ownership\n\n## PS-001 Ownership\n\n- Status: agreed\n- Requirement: Export is core except licensed content.\n"],
    ["specification/DISCOVERY.md",`# Discovery\n\n- Status: active\n- Session: main\n- Area: specification/ownership.md\n- Question ID: ${pending?.id??"none"}\n- Open question: ${pending?.text??"none"}\n- Next action: Continue discovery.\n`],
    [JOURNAL,render(rows)]
  ]);
}
test("the committed journal is the snapshot, so a relabelled earlier question is refused",()=>{
  const root=mkdtempSync(join(tmpdir(),"pm-journal-"));
  const git=(...args:string[])=>execFileSync("git",args,{cwd:root,stdio:"ignore"});
  try {
    mkdirSync(join(root,"planning/specification"),{recursive:true});
    const dir=join(root,"planning"), question=q("Q-001");
    writeFileSync(join(dir,JOURNAL),render([question,a(question.id)]));
    expect(committedJournal(root,dir)).toBeUndefined();
    git("init","-q");
    expect(committedJournal(root,dir)).toBeUndefined();
    git("add","-A");
    git("-c","user.email=t@t","-c","user.name=T","commit","-qm","journal");
    expect(committedJournal(root,dir)).toContain('"type":"answer"');
    // Relabelling the committed question's options is a rewrite of history.
    const relabelled={...question,options:[{key:"A",label:"Platform only"},{key:"B",label:"Creator"}]};
    writeFileSync(join(dir,JOURNAL),render([relabelled,a(question.id)]));
    const snapshot=committedJournal(root,dir);
    expect(snapshot).toContain("Platform");
    expect(validateJournal(files([relabelled,a(question.id)]),snapshot).errors)
      .toContain("Historical discovery events changed or removed.");
  } finally {
    rmSync(root,{recursive:true,force:true});
  }
});
test("exact terse hybrid and caveat persist through interruption before apply",()=>{
  const question=q("Q-001"), answer=a(question.id);
  const before=files([question,answer],question);
  const state=validateJournal(before);
  expect(state.errors).toEqual([]);
  expect(state.answer?.text).toBe(answer.text);
  expect(state.pending?.id).toBe(question.id);
  expect(validateJournal(files([question,answer,applied(question.id)]),before.get(JOURNAL)).applied).toBe(1);
});
test("rejects overlapping, unmatched and rewritten historical decisions",()=>{
  const question=q("Q-001"), before=files([question,a(question.id)],question);
  expect(validateJournal(files([question,q("Q-002")],question)).errors.length>0).toBe(true);
  expect(validateJournal(files([question,a(question.id),applied(question.id,["PS-999"])]),before.get(JOURNAL)).errors.length>0).toBe(true);
  expect(validateJournal(files([question,a(question.id,"A"),applied(question.id)]),before.get(JOURNAL)).errors.length>0).toBe(true);
  expect(validateJournal(files([question,a(question.id),applied(question.id)]),before.get(JOURNAL)).errors).toEqual([]);
  expect(validateJournal(files([question],question),before.get(JOURNAL)).errors.length>0).toBe(true);
});
test("long multi-area discovery retains 120 decisions and later cross-area corrections",()=>{
  const rows:unknown[]=[], book=files([]), paths:string[]=[];
  for(let i=1;i<=20;i++){
    const num=String(i+1).padStart(3,"0"), path=`specification/area-${i}.md`;
    paths.push(`[Area ${i}](${path})`);
    book.set(path,`# Area ${i}\n\n## PS-${num} Requirement\n\n- Status: agreed\n- Requirement: Contextual behaviour ${i}.\n- Source: User discovery\n`);
  }
  book.set("SPECIFICATION.md",book.get("SPECIFICATION.md")+"\n"+paths.join("\n")+"\n");
  for(let i=1;i<=120;i++){
    const id="Q-"+String(i).padStart(3,"0"), area=(i-1)%20+1;
    const ps="PS-"+String(area+1).padStart(3,"0");
    rows.push(q(id,"area-"+area,`Decision ${i}?`),a(id,i===120?"Remove earlier stock tracking; retain context-aware availability.":"C with B, subject to region."),applied(id,i===120?["PS-001",ps]:[ps]));
  }
  book.set(JOURNAL,render(rows));
  expect(validateJournal(book).errors).toEqual([]);
  expect(validateJournal(book).applied).toBe(120);
  expect(checkSpecification(book)).toEqual([]);
  expect(parseProduct(book).areas.length).toBe(21);
  expect(parseProduct(book).requirements.length).toBe(21);
  expect(JSON.stringify(parseProduct(book)).includes("DISCOVERY-JOURNAL")).toBe(false);
});
test("checkpoint mismatch, duplicate IDs and premature completion are not silently accepted",()=>{
  const question=q("Q-001");
  expect(validateJournal(files([question])).errors.length>0).toBe(true);
  const pending=files([question,a(question.id)],question);
  pending.set("specification/DISCOVERY.md",pending.get("specification/DISCOVERY.md")!.replace("Status: active","Status: complete"));
  expect(validateJournal(pending).errors.length>0).toBe(true);
  expect(validateJournal(files([question,a(question.id),applied(question.id),question],question)).errors.length>0).toBe(true);
});

test("rejects repeated settled decisions across areas, IDs and different phrasing",()=>{
  const first={...q("Q-001"),decisionKey:"content-ownership"};
  const history=[first,a(first.id),applied(first.id)];
  for(const next of [q("Q-002","export"," WHO owns the content! "),{...q("Q-002","export","Which party retains ownership?"),decisionKey:"content-ownership"}]) {
    expect(validateJournal(files([...history,next],next)).errors).toContain("Q-002: decision already answered by Q-001; reuse it or record an explicit reason to revisit.");
  }
  const revisit={...q("Q-002"),decisionKey:"content-ownership",revisits:"Q-001",revisitReason:"User explicitly revised ownership."};
  expect(validateJournal(files([...history,revisit],revisit)).errors).toEqual([]);
});

test("existing decision lookup reuses the latest applied answer and requirement crosswalk",()=>{
  const first={...q("Q-001"),decisionKey:"content-ownership"};
  const revision={...q("Q-002","export","Who retains the rights?"),decisionKey:"content-ownership",revisits:"Q-001",revisitReason:"Explicit user revision"};
  const rows=[first,a(first.id,"Owners"),applied(first.id),revision,a(revision.id,"Creators retain rights"),applied(revision.id)];
  expect(validateJournal(files(rows)).errors).toEqual([]);
  expect(findDecision(rows,"CONTENT ownership")?.answer.text).toBe("Creators retain rights");
  expect(findDecision(rows,"content-ownership")?.application.requirements).toEqual(["PS-001"]);
  expect(findDecision(rows,"Q-001")?.answer.text).toBe("Creators retain rights");
  expect(findDecision(rows,"entirely unknown")).toBeNull();
  const pending={...q("Q-003","export","New unanswered decision?"),decisionKey:"new-question"};
  expect(findDecision([...rows,pending],"new-question")).toBeNull();
});

test("new question boundary requires a semantic key without rewriting legacy pending history",()=>{
  const legacy=q("Q-001"); const keyed={...legacy,decisionKey:"content-ownership"};
  expect(validateJournal(files([legacy],legacy)).errors).toEqual([]);
  expect(newQuestionErrors(validateJournal(files([legacy],legacy)))).toContain("New questions require a stable decisionKey before asking.");
  expect(newQuestionErrors(validateJournal(files([keyed],keyed)))).toEqual([]);
  expect(newQuestionErrors(validateJournal(files([keyed,a(keyed.id)],keyed))).length).toBeGreaterThan(0);
});
