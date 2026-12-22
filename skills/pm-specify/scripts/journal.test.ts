import { expect, test } from "bun:test";
import { JOURNAL, validateJournal } from "./journal.ts";
import { parseProduct } from "../../pm-export/scripts/product.ts";
import { checkSpecification } from "../../pm-lint/scripts/specification.ts";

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
