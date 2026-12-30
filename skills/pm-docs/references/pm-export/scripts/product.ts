// Deterministic product-book projection. No network, model, or writes.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type Criterion = { id: string; method: string; text: string };
export type Requirement = {
  id: string; title: string; path: string; status: string; requirement: string;
  source: string | null; horizon: string | null; dependencies: string[];
  items: string[]; criteria: Criterion[]; fingerprint: string; history: string;
  replacedBy: string | null;
};
export type Receipt = {
  criterion: string; item: string; outcome: string; fingerprint: string;
  revision: string; evidence: string; release: string | null;
};
export type ProductFinding = { path: string; id: string; severity: "error" | "warning"; message: string };
const idPattern = /^PS-\d{3,}$/;
const itemPattern = /^R-\d{3,}$/;
const methods = new Set(["unit", "property", "contract", "integration", "architecture", "e2e", "security", "manual", "other"]);
const statuses = new Set(["agreed", "proposed", "deferred", "excluded", "superseded"]);
const ids = (s: string) => s && s !== "none" ? s.split(",").map((x) => x.trim()) : [];
// Remove comments and fenced examples before recognising headings/fields.
export function prose(text: string): string {
  let fence = "";
  return text.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/).map((line) => {
    const m = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (m && m[1][0] === fence[0] && m[1].length >= fence.length && /^ {0,3}[`~]+\s*$/.test(line)) fence = "";
      return "";
    }
    if (m) { fence = m[1]; return ""; }
    return line;
  }).join("\n");
}
function blocks(text: string) {
  return prose(text).split(/^## /m).slice(1).map((block) => {
    const at = block.indexOf("\n");
    return { heading: (at < 0 ? block : block.slice(0, at)).trim(), body: at < 0 ? "" : block.slice(at + 1).trim() };
  });
}
function values(body: string, field: string): string[] {
  const lines = body.split("\n");
  const result: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i].startsWith(`- ${field}:`)) continue;
    let value = lines[i].slice(field.length + 3).trim();
    while (i + 1 < lines.length && /^ {2,}\S/.test(lines[i + 1]) && !/^\s+- /.test(lines[i + 1])) value += " " + lines[++i].trim();
    result.push(value);
  }
  return result;
}
const first = (body: string, field: string) => values(body, field)[0] ?? "";
export function fingerprint(r: Pick<Requirement, "requirement" | "criteria" | "dependencies" | "status" | "history">): string {
  return createHash("sha256").update(JSON.stringify([r.status, r.requirement, r.criteria, r.dependencies, r.history.split(/^### History\s*$/m)[0].trim()])).digest("hex");
}
export function readProductFiles(pmDir: string): Map<string, string> {
  const out = new Map<string, string>();
  const read = (path: string) => {
    const full = join(pmDir, path);
    if (existsSync(full)) out.set(path, readFileSync(full, "utf8"));
  };
  for (const f of ["SPECIFICATION.md", "ROADMAP.md", "NOW.md", "LOG.md"]) read(f);
  const dir = join(pmDir, "specification");
  if (existsSync(dir)) for (const f of readdirSync(dir, { withFileTypes: true }).sort((a,b) => a.name.localeCompare(b.name))) {
    if (f.isFile() && f.name.endsWith(".md")) read(`specification/${f.name}`);
  }
  return out;
}
export function parseProduct(files: Map<string, string>) {
  const index = files.get("SPECIFICATION.md");
  const findings: ProductFinding[] = [];
  const requirements: Requirement[] = [];
  const receipts: Receipt[] = [];
  const areas: {path: string; title: string}[] = [];
  const issue = (path: string, id: string, message: string, severity: ProductFinding["severity"] = "error") => findings.push({path,id,severity,message});
  for (const [path, text] of [...files].sort(([a],[b]) => a.localeCompare(b))) {
    if (!/^specification\/[^/]+\.md$/.test(path) || /\/(DISCOVERY|EVIDENCE|DISCOVERY-JOURNAL)\.md$/.test(path)) continue;
    areas.push({path,title: /^# (.+)$/m.exec(prose(text))?.[1] ?? path});
    for (const block of blocks(text)) {
      const m = /^(PS-\d{3,}) (.+)$/.exec(block.heading);
      if (!m) continue;
      const {body} = block;
      const criteria: Criterion[] = [];
      const seen = new Set<string>();
      for (const line of values(body,"Acceptance")) {
        const [id, method, ...rest] = line.split("|").map(x => x.trim());
        const text = rest.join(" | ");
        if (!/^AC-\d{3,}$/.test(id) || !methods.has(method) || !text || seen.has(id)) issue(path,m[1],`Invalid or duplicate acceptance criterion: ${line}`);
        else { seen.add(id); criteria.push({id,method,text}); }
      }
      for (const name of ["Source","Horizon","Dependencies","Delivery items"]) if (values(body,name).length > 1) issue(path,m[1],`Duplicate ${name} field.`);
      const req: Requirement = {id:m[1],title:m[2],path,status:first(body,"Status"),requirement:first(body,"Requirement"),source:first(body,"Source") || null,horizon:first(body,"Horizon") || null,dependencies:ids(first(body,"Dependencies")),items:ids(first(body,"Delivery items")),criteria,fingerprint:"",history:body,replacedBy:first(body,"Replaced by") || null};
      req.fingerprint = fingerprint(req);
      requirements.push(req);
      if (!statuses.has(req.status) || !req.requirement) issue(path,req.id,"Status or requirement missing/invalid.");
      if (req.status === "agreed" && !req.source) issue(path,req.id,"Agreed requirement has no source.","warning");
      if (req.status === "agreed" && !criteria.length) issue(path,req.id,"Agreed requirement has no acceptance criteria.","warning");
      if (req.items.length && req.status !== "agreed") issue(path,req.id,"Only agreed requirements may be assigned for delivery.","warning");
    }
  }
  const byId = new Map<string, Requirement>();
  for (const r of requirements) {
    if (byId.has(r.id)) issue(r.path,r.id,"Duplicate requirement ID.");
    byId.set(r.id,r);
  }
  // Only actual item declarations, not arbitrary prose references, count.
  const knownItems = new Set<string>();
  for (const m of (files.get("ROADMAP.md") ?? "").matchAll(/^### (R-\d{3,}) /gm)) knownItems.add(m[1]);
  for (const m of (files.get("NOW.md") ?? "").matchAll(/^- Item: (R-\d{3,}) /gm)) knownItems.add(m[1]);
  for (const m of (files.get("LOG.md") ?? "").matchAll(/^- \d{4}-\d{2}-\d{2} (R-\d{3,}) /gm)) knownItems.add(m[1]);
  for (const r of requirements) {
    for (const dep of r.dependencies) {
      if (!idPattern.test(dep) || !byId.has(dep)) issue(r.path,r.id,`Unknown dependency ${dep}.`);
      else if (r.status === "agreed" && byId.get(dep)?.status !== "agreed") issue(r.path,r.id,`Dependency ${dep} is not agreed.`,"warning");
    }
    for (const item of r.items) if (!itemPattern.test(item) || !knownItems.has(item)) issue(r.path,r.id,`Unknown delivery item ${item}.`);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string) {
    const r = byId.get(id);
    if (!r || visited.has(id)) return;
    if (visiting.has(id)) { issue(r.path,id,"Requirement dependency cycle."); return; }
    visiting.add(id);
    for (const dep of r.dependencies) visit(dep);
    visiting.delete(id); visited.add(id);
  }
  for (const r of requirements) visit(r.id);
  // Evidence for a requirement also depends on every prerequisite's content.
  // Keep the existing fingerprint for requirements without prerequisites.
  const localFingerprints = new Map(requirements.map(r=>[r.id,r.fingerprint]));
  const contexts = new Map<string,string[]>();
  for (const r of requirements) {
    const seen = new Set([r.id]), pending = [...r.dependencies], deps: string[] = [];
    while (pending.length) {
      const id = pending.pop()!;
      if (seen.has(id)) continue;
      seen.add(id); deps.push(id);
      pending.push(...(byId.get(id)?.dependencies ?? []));
    }
    deps.sort(); contexts.set(r.id,deps);
    if (deps.length) r.fingerprint = createHash("sha256").update(JSON.stringify([
      localFingerprints.get(r.id),deps.map(id=>[id,localFingerprints.get(id) ?? null])
    ])).digest("hex");
  }
  const cyclic = new Set(findings.filter(f=>f.message==="Requirement dependency cycle.").map(f=>f.id));
  const prerequisitesReady = (r:Requirement) => !cyclic.has(r.id) && (contexts.get(r.id) ?? []).every(id=>{
    const prerequisite=byId.get(id);
    return !cyclic.has(id) && prerequisite?.status==="agreed" && prerequisite.criteria.length>0;
  });
  const ledger = files.get("specification/EVIDENCE.md") ?? "";
  for (const line of values(prose(ledger),"Evidence")) {
    const parts = line.split("|").map(x=>x.trim());
    const [criterion,item,outcome,hash,revision,evidence,release] = parts;
    const [rid,cid] = (criterion ?? "").split("/");
    const r = byId.get(rid);
    if (parts.length !== 7 || !r || !/^AC-\d{3,}$/.test(cid ?? "") || !itemPattern.test(item ?? "") || !knownItems.has(item) ||
        !["implemented","verified","failed","released"].includes(outcome) || !/^[a-f0-9]{64}$/.test(hash ?? "") || !/^[a-f0-9]{7,64}$/.test(revision ?? "") || !evidence || !release || (outcome === "released" && release === "none")) {
      issue("specification/EVIDENCE.md",criterion ?? "",`Invalid evidence record: ${line}`); continue;
    }
    // Old revisions remain historical. Current evidence must map to a live criterion and item.
    if (hash === r.fingerprint && (!r.criteria.some(c => c.id === cid) || !r.items.includes(item))) {
      issue("specification/EVIDENCE.md",criterion,"Current evidence does not match an assigned criterion/item."); continue;
    }
    if (outcome === "released" && receipts.filter(e=>e.criterion===criterion && e.item===item && e.fingerprint===hash && e.revision===revision).at(-1)?.outcome !== "verified") {
      issue("specification/EVIDENCE.md",criterion,"Release requires a preceding verified receipt for the same revision."); continue;
    }
    receipts.push({criterion,item,outcome,fingerprint:hash,revision,evidence,release:release === "none" ? null : release});
  }
  const coverage = requirements.map(r => {
    const checks = r.criteria.map(c => {
      const outcomes = r.items.map(item => prerequisitesReady(r) ? receipts.filter(e => e.criterion === `${r.id}/${c.id}` && e.fingerprint === r.fingerprint && item === e.item).at(-1)?.outcome ?? "unverified" : "unverified");
      const all = (values: string[]) => outcomes.length > 0 && outcomes.every(o=>values.includes(o));
      return {id:c.id,outcome:all(["released"]) ? "released" : all(["verified","released"]) ? "verified" : all(["implemented","verified","released"]) ? "implemented" : outcomes.includes("failed") ? "failed" : "unverified"};
    });
    const all = (outcomes: string[]) => checks.length > 0 && checks.every(c=>outcomes.includes(c.outcome));
    const state = r.status !== "agreed" ? "not-in-scope" : all(["released"]) ? "released" : all(["verified","released"]) ? "verified" : all(["implemented","verified","released"]) ? "implemented" : r.items.length ? "planned" : "unplanned";
    return {id:r.id,state,checks};
  });
  return {index:index ?? "",areas,requirements,receipts,coverage,findings};
}
export function productProjection(files: Map<string,string>) {
  if (!files.has("SPECIFICATION.md")) return null;
  return parseProduct(files);
}
// Allocate without reusing superseded IDs; write/commit still needs the PM session guard.
export function nextRequirementId(requirements: Requirement[]): string {
  return "PS-" + String(Math.max(0,...requirements.map(r=>Number(r.id.slice(3))))+1).padStart(3,"0");
}
export function impact(requirements: Requirement[], id: string): Requirement[] {
  const affected = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const r of requirements) if (!affected.has(r.id) && r.dependencies.some(d=>affected.has(d))) { affected.add(r.id); changed=true; }
  }
  return requirements.filter(r=>affected.has(r.id));
}
export function gate(product: ReturnType<typeof parseProduct>, item: string, revision?: string): string[] {
  const errors = product.findings.filter(f=>f.severity==="error").map(f=>f.message);
  for (const r of itemContext(product.requirements,item))
    if (r.status !== "agreed" || !r.criteria.length) errors.push(`${r.id}: not agreed or no acceptance criteria.`);
  for (const r of product.requirements.filter(r=>r.items.includes(item))) {
    for (const c of r.criteria) {
      const match = product.receipts.filter(e=>e.item===item && e.criterion===`${r.id}/${c.id}` && e.fingerprint===r.fingerprint).at(-1);
      if (!match || !["verified","released"].includes(match.outcome) || (revision && match.revision !== revision)) errors.push(`${r.id}/${c.id}: no current passing evidence for ${item}.`);
    }
  }
  return errors;
}

// A compact read-only requirement packet for one owner/worker. Include
// transitive prerequisites, not the full product book or private history.
export function itemContext(requirements: Requirement[], item: string) {
  const byId = new Map(requirements.map(r=>[r.id,r]));
  const found = new Set<string>();
  const include = (id:string) => {
    if(found.has(id))return;
    found.add(id);
    for(const dep of byId.get(id)?.dependencies ?? []) include(dep);
  };
  for(const r of requirements)if(r.items.includes(item))include(r.id);
  return requirements.filter(r=>found.has(r.id)).map(({history, ...r})=>r);
}
export function diffRequirements(before: Requirement[], after: Requirement[]) {
  const old = new Map(before.map(r=>[r.id,r]));
  const current = new Map(after.map(r=>[r.id,r]));
  return {
    added: after.filter(r=>!old.has(r.id)).map(r=>r.id),
    removed: before.filter(r=>!current.has(r.id)).map(r=>r.id),
    changed: after.filter(r=>old.has(r.id) && old.get(r.id)!.fingerprint!==r.fingerprint).map(r=>({
      id:r.id, before:old.get(r.id)!.fingerprint, after:r.fingerprint, affected:impact(after,r.id).map(x=>x.id)
    })),
    metadataChanged: after.filter(r=>old.has(r.id) && old.get(r.id)!.fingerprint===r.fingerprint &&
      JSON.stringify([r.title,r.path,r.horizon,r.source,r.items,r.replacedBy])!==JSON.stringify([old.get(r.id)!.title,old.get(r.id)!.path,old.get(r.id)!.horizon,old.get(r.id)!.source,old.get(r.id)!.items,old.get(r.id)!.replacedBy])).map(r=>r.id)
  };
}
