/** Delivery traceability: read-only, bounded repository data, no command execution. */
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve } from "node:path";
import { detectPmRoot } from "../../pm-docs/references/pm-export/scripts/planning.ts";
import { impact as productImpact, parseProduct, readProductFiles, type Requirement } from "../../pm-docs/references/pm-export/scripts/product.ts";

export const DOMAINS = {
  product: ["research", "outcome"],
  experience: ["journey"],
  "design-system": ["design-system", "tokens"],
  architecture: ["architecture"],
  contracts: ["contract"],
  engineering: ["engineering"],
  security: ["security"],
  operations: ["operations"],
} as const;
const kinds = new Set<string>([...Object.values(DOMAINS).flat(), "prototype", "release", "implementation", "verification"]);
const sha = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");
// Keep text reviews portable across Git checkout line-ending settings; binaries remain byte-exact.
function artifactContent(path: string, bytes: Buffer): string | Buffer {
  if (!/\.(?:md|json|jsonc|ts|tsx|js|mjs|cjs|jsx|css|html?|ya?ml|xml|cs|csproj|sln|props|targets|likec4|c4|mmd|puml|proto|sql|txt|toml|conf|ini|svg|py)$/i.test(path)) return bytes;
  try { return new TextDecoder("utf-8", {fatal:true,ignoreBOM:true}).decode(bytes).replace(/\r\n/g,"\n"); } catch { return bytes; }
}
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every(str) && new Set(v).size === v.length;
const aid = /^DA-\d{3,}$/;
const rid = /^R-\d{3,}$/;
const ps = /^PS-\d{3,}$/;
const hash = /^[0-9a-f]{64}$/;
export type Artifact = { id: string; kind: string; path: string; requirements: string[]; dependsOn: string[]; review?: {fingerprint: string; source: string} };
export type Slice = { item: string; domains: string[]; reason: string; artifacts: string[] };
export type DeliveryIndex = { version: 1; artifacts: Artifact[]; slices: Slice[] };
type Finding = { id: string; message: string };
type ArtifactView = Artifact & { fingerprint: string | null; state: "current" | "unreviewed" | "stale" | "invalid" };
type MetricView = { metric: string; unit: string; baseline: number | null; target: number; direction: string; observed: number | null; release: string | null; source: string; observedAt: string | null; observationSource: string | null; state: "planned" | "met" | "missed" };
export type DeliveryView = { adopted: boolean; findings: Finding[]; artifacts: ArtifactView[]; slices: Slice[]; metrics: Record<string, MetricView[]> };

function beneath(root: string, path: string): boolean {
  const rel = relative(root, path);
  return !!rel && !isAbsolute(rel) && rel !== ".." && !rel.startsWith("../") && !rel.startsWith("..\\");
}
function readBounded(root: string, path: string): Buffer {
  if (!str(path) || isAbsolute(path) || /^[a-z]:/i.test(path) || path.includes("\\") ||
      path.split("/").some(p => !p || p === "." || p === ".." || [".git", "node_modules"].includes(p.toLowerCase())))
    throw new Error("Use a normalised repository-relative file path, not Git metadata or dependencies.");
  const base = realpathSync(root), target = resolve(base, path), real = realpathSync(target);
  const stat = lstatSync(target);
  if (!beneath(base, real) || stat.isSymbolicLink() || !stat.isFile() || stat.size === 0 || stat.size > 16 * 1024 * 1024)
    throw new Error("File must be nonempty, within repository, and at most 16 MiB.");
  return readFileSync(target);
}
function parseIndex(raw: unknown, add: (id: string,message: string)=>void): DeliveryIndex {
  const index: DeliveryIndex = {version:1,artifacts:[],slices:[]};
  if (!obj(raw) || raw.version !== 1 || !Array.isArray(raw.artifacts) || !Array.isArray(raw.slices)) {
    add("delivery.json", "Expected version 1 with artifacts and slices arrays."); return index;
  }
  const ids = new Set<string>(), paths = new Set<string>();
  for (const a of raw.artifacts) {
    if (!obj(a) || !str(a.id) || !aid.test(a.id) || !str(a.kind) || !kinds.has(a.kind) || !str(a.path) ||
        !strings(a.requirements) || !a.requirements.every(x=>ps.test(x)) || !strings(a.dependsOn) ||
        !a.dependsOn.every(x=>aid.test(x))) { add("delivery.json","Invalid artifact record."); continue; }
    if (a.path === "delivery.json" || ids.has(a.id) || paths.has(a.path.toLowerCase())) { add(a.id,"Duplicate artifact ID or path, or self-referential index."); continue; }
    ids.add(a.id); paths.add(a.path.toLowerCase());
    const artifact: Artifact = {id:a.id,kind:a.kind,path:a.path,requirements:a.requirements,dependsOn:a.dependsOn};
    if (a.review !== undefined) {
      if (!obj(a.review) || !str(a.review.fingerprint) || !hash.test(a.review.fingerprint) || !str(a.review.source)) add(a.id,"Invalid review fingerprint or evidence source.");
      else artifact.review = {fingerprint:a.review.fingerprint,source:a.review.source};
    }
    index.artifacts.push(artifact);
  }
  const items = new Set<string>();
  for (const s of raw.slices) {
    if (!obj(s) || !str(s.item) || !rid.test(s.item) || !strings(s.domains) || !s.domains.every(d=>Object.hasOwn(DOMAINS,d)) ||
        !str(s.reason) || !strings(s.artifacts) || !s.artifacts.every(x=>aid.test(x)) || items.has(s.item)) {
      add("delivery.json","Invalid or duplicate slice; require item, domains, reason, artifacts."); continue;
    }
    items.add(s.item); index.slices.push({item:s.item,domains:s.domains,reason:s.reason,artifacts:s.artifacts});
  }
  return index;
}

/** Structural subset of DTCG JSON: token/group separation, inherited types, aliases and cycles.
 * Project-native validators are still required for full format and value conformance. */
export function tokenErrors(raw: unknown): string[] {
  const errors: string[] = [], tokens = new Map<string,unknown>();
  const walk = (v: unknown, path: string, type: unknown) => {
    if (!obj(v)) { errors.push(`${path || "tokens"}: expected a token or group object.`); return; }
    const children = Object.keys(v).filter(k=>!k.startsWith("$"));
    if (Object.hasOwn(v,"$value")) {
      if (!path || children.length) errors.push(`${path}: token cannot contain child tokens.`);
      if (!str(v.$type ?? type) && !(typeof v.$value === "string" && /^\{[^{}]+\}$/.test(v.$value))) errors.push(`${path}: missing token type.`);
      tokens.set(path,v.$value); return;
    }
    // DTCG group root token uses $root; its alias path is the group name.
    if (Object.hasOwn(v,"$root")) walk(v.$root,path,v.$type ?? type);
    for (const key of children) walk(v[key],path ? `${path}.${key}` : key,v.$type ?? type);
  };
  walk(raw,"",undefined);
  if (!tokens.size) errors.push("No tokens defined.");
  const visiting = new Set<string>(), done = new Set<string>();
  const refs = (v: unknown): string[] => typeof v === "string" ? [...v.matchAll(/\{([^{}]+)\}/g)].map(m=>m[1]!) :
    Array.isArray(v) ? v.flatMap(refs) : obj(v) ? Object.values(v).flatMap(refs) : [];
  const visit = (id:string) => {
    if (visiting.has(id)) { errors.push(`Token alias cycle: ${id}.`); return; }
    if (done.has(id)) return; visiting.add(id);
    for (const target of refs(tokens.get(id))) {
      if (!tokens.has(target)) errors.push(`${id}: unknown token alias ${target}.`);
      else visit(target);
    }
    visiting.delete(id); done.add(id);
  };
  for (const id of tokens.keys()) visit(id);
  return errors;
}

/** Outcomes are measurements, not acceptance receipts. A plan cannot count as observed. */
export function metricsOf(raw: unknown): {metrics: MetricView[]; errors: string[]} {
  const metrics: MetricView[] = [], errors: string[] = [];
  if (!obj(raw) || !Array.isArray(raw.metrics) || !raw.metrics.length) return {metrics,errors:["Expected a nonempty metrics array."]};
  const seen = new Set<string>();
  const finite = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
  for (const m of raw.metrics) {
    if (!obj(m) || !str(m.metric) || seen.has(m.metric.toLowerCase()) || !str(m.unit) || !str(m.source) ||
        (m.baseline !== null && !finite(m.baseline)) || !finite(m.target) || !["at-least","at-most"].includes(String(m.direction))) {
      errors.push("Invalid or duplicate metric; define baseline (null if unknown), target, unit, direction and source."); continue;
    }
    seen.add(m.metric.toLowerCase());
    const observation = m.observation;
    let observed: number|null=null, release:string|null=null, observedAt:string|null=null, observationSource:string|null=null, state:MetricView["state"]="planned";
    if (observation !== undefined) {
      if (!obj(observation) || !finite(observation.value) || !str(observation.release) || !str(observation.source) ||
          !str(observation.at) || !/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(observation.at) || !Number.isFinite(Date.parse(observation.at))) {
        errors.push(`${m.metric}: observation requires value, release identifier, date and evidence source.`);
      } else {
        observed=observation.value; release=observation.release; observedAt=observation.at; observationSource=observation.source;
        state=(m.direction==="at-least" ? observed>=m.target : observed<=m.target) ? "met" : "missed";
      }
    }
    metrics.push({metric:m.metric,unit:m.unit,baseline:m.baseline as number|null,target:m.target,direction:String(m.direction),observed,release,source:m.source,observedAt,observationSource,state});
  }
  return {metrics,errors};
}

export function inspectDelivery(root: string, requirements: Requirement[], raw?: unknown): DeliveryView {
  const findings: Finding[] = [], metrics: Record<string,MetricView[]> = {};
  const add = (id:string,message:string)=>findings.push({id,message});
  if (raw === undefined && !existsSync(resolve(root,"delivery.json"))) return {adopted:false,findings,artifacts:[],slices:[],metrics};
  if (raw === undefined) {
    try { raw=JSON.parse(readBounded(root,"delivery.json").toString("utf8")); }
    catch(e) { add("delivery.json",String(e)); return {adopted:true,findings,artifacts:[],slices:[],metrics}; }
  }
  const index=parseIndex(raw,add);
  const byId=new Map(index.artifacts.map(a=>[a.id,a]));
  const byReq=new Map(requirements.map(r=>[r.id,r]));
  const memo=new Map<string,string|null>(), visiting=new Set<string>();
  function requirementInputs(ids:string[]) {
    const found=new Set<string>(); let valid=true;
    const visit=(id:string)=>{
      if(found.has(id))return; found.add(id);
      const r=byReq.get(id); if(!r || r.status!=="agreed" || !r.criteria.length) {valid=false; return;}
      for(const dep of r.dependencies)visit(dep);
    };
    ids.forEach(visit);
    return valid ? [...found].sort().map(id=>[id,byReq.get(id)!.fingerprint]) : null;
  }
  function fingerprint(id:string): string|null {
    if(memo.has(id))return memo.get(id)!;
    if(visiting.has(id)){add(id,"Artifact dependency cycle.");return null;}
    const a=byId.get(id); if(!a)return null;
    visiting.add(id); let bytes:Buffer|undefined;
    try {
      bytes=readBounded(root,a.path);
      if(a.kind==="tokens" || a.kind==="outcome" || (a.kind==="contract" && a.path.toLowerCase().endsWith(".json"))) {
        const value=JSON.parse(bytes.toString("utf8"));
        if(a.kind==="tokens") for(const error of tokenErrors(value))add(id,error);
        else if(a.kind==="outcome") {const result=metricsOf(value);metrics[id]=result.metrics;for(const error of result.errors)add(id,error);}
        else if(!obj(value))add(id,"JSON contract must contain an object.");
        else if(Object.hasOwn(value,"openapi") && (!str(value.openapi)||!obj(value.info)||!str(value.info.title)||!str(value.info.version)||!obj(value.paths)))add(id,"OpenAPI contract is missing version, info or paths; use the native validator.");
        else if(Object.hasOwn(value,"asyncapi") && (!str(value.asyncapi)||!obj(value.info)||!str(value.info.title)||!str(value.info.version)||!obj(value.channels)))add(id,"AsyncAPI contract is missing version, info or channels; use the native validator.");
      }
    } catch(e){add(id,`${a.path}: ${String(e)}`);}
    const req=requirementInputs(a.requirements);
    if(req===null)add(id,"Missing, non-agreed or untestable requirement (including prerequisites).");
    const deps=[...a.dependsOn].sort().map(d=>[d,fingerprint(d)]);
    if(deps.some(([,f])=>f===null))add(id,"Missing or invalid artifact dependency.");
    const valid=bytes && req!==null && !deps.some(([,f])=>f===null) && !findings.some(f=>f.id===id);
    const result=valid ? sha(JSON.stringify([a.id,a.kind,a.path,sha(artifactContent(a.path,bytes!)),req,deps])) : null;
    visiting.delete(id);memo.set(id,result);return result;
  }
  const artifacts:ArtifactView[]=index.artifacts.map(a=>{
    const f=fingerprint(a.id);
    return {...a,fingerprint:f,state:f===null?"invalid":!a.review?"unreviewed":a.review.fingerprint===f?"current":"stale"};
  });
  const accessible=(ids:string[])=>{
    const found=new Set<string>();
    const visit=(id:string)=>{if(found.has(id))return;found.add(id);byId.get(id)?.dependsOn.forEach(visit);};
    ids.forEach(visit);return [...found];
  };
  for(const slice of index.slices) {
    const selected=accessible(slice.artifacts);
    const actualKinds=new Set(selected.map(id=>byId.get(id)?.kind));
    for(const id of selected)if(!byId.has(id))add(slice.item,`Missing artifact ${id}.`);
    for(const domain of slice.domains)for(const kind of DOMAINS[domain as keyof typeof DOMAINS])
      if(!actualKinds.has(kind))add(slice.item,`${domain} requires a ${kind} artifact.`);
    for(const r of requirements.filter(r=>r.items.includes(slice.item)))
      if(slice.domains.length && !selected.some(id=>byId.get(id)?.requirements.includes(r.id)))add(slice.item,`No design/evidence artifact links ${r.id}.`);
  }
  return {adopted:true,findings,artifacts,slices:index.slices,metrics};
}
export function deliveryGate(view:DeliveryView,item:string): string[] {
  if(!view.adopted)return [];
  const scope=view.slices.find(s=>s.item===item);
  if(!scope)return [...view.findings.filter(f=>f.id==="delivery.json").map(f=>f.message),`${item}: no delivery scope; select applicable domains, or record why no additional design is needed.`];
  const errors=view.findings.filter(f=>f.id==="delivery.json"||f.id===item).map(f=>f.message);
  const seen=new Set<string>();
  const visit=(id:string)=>{
    if(seen.has(id))return;seen.add(id);
    const a=view.artifacts.find(a=>a.id===id);
    if(!a||a.state!=="current")errors.push(`${id}: ${a?.state ?? "missing"} artifact review.`);
    if(a)a.dependsOn.forEach(visit);
  };
  scope.artifacts.forEach(visit);return errors;
}
export function deliveryImpact(view:DeliveryView,requirements:Requirement[],id:string) {
  const reqs=id.startsWith("PS-")?productImpact(requirements,id).map(r=>r.id):[];
  const affected=new Set(view.artifacts.filter(a=>a.id===id||a.requirements.some(r=>reqs.includes(r))).map(a=>a.id));
  let changed=true;
  while(changed){changed=false;for(const a of view.artifacts)if(!affected.has(a.id)&&a.dependsOn.some(d=>affected.has(d))){affected.add(a.id);changed=true;}}
  return {requirements:reqs,artifacts:view.artifacts.filter(a=>affected.has(a.id)).map(a=>({id:a.id,path:a.path,state:a.state})),
    items:[...new Set([...requirements.filter(r=>reqs.includes(r.id)).flatMap(r=>r.items),...view.slices.filter(s=>s.artifacts.some(a=>affected.has(a))).map(s=>s.item)])]};
}
export function deliveryReport(view:DeliveryView):string {
  const cell=(s:unknown)=>String(s??"unknown").replace(/[\r\n]+/g," ").replace(/\|/g,"\\|").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const lines=["# Delivery knowledge","",view.adopted?"Generated from delivery.json; artifact review is not implementation or release evidence.":"No delivery index adopted.","",
    "## Artifacts","","| ID | Domain artifact | File | Requirement links | Review |","| --- | --- | --- | --- | --- |",
    ...view.artifacts.map(a=>`| ${a.id} | ${a.kind} | ${cell(a.path)} | ${a.requirements.join(", ")||"shared"} | ${a.state} |`),
    "","## Delivery scopes","","| Item | Domains | Reason | Readiness |","| --- | --- | --- | --- |",
    ...view.slices.map(s=>`| ${s.item} | ${s.domains.join(", ")||"direct"} | ${cell(s.reason)} | ${deliveryGate(view,s.item).length?"blocked":"design current"} |`),
    "","## Product outcomes","","| Artifact | Metric | Baseline | Target | Observed | Release | Evidence | State |","| --- | --- | --- | --- | --- | --- | --- | --- |",
    ...Object.entries(view.metrics).flatMap(([id,ms])=>ms.map(m=>`| ${id} | ${cell(m.metric)} | ${cell(m.baseline)} | ${m.direction} ${m.target} ${cell(m.unit)} | ${cell(m.observed)} | ${cell(m.release)} | ${cell([m.observationSource ?? m.source,m.observedAt].filter(Boolean).join(" "))} | ${m.state} |`)),
    "","## Findings","",...(view.findings.length?view.findings.map(f=>`- ${f.id}: ${cell(f.message)}`):["No structural findings."]),""];return lines.join("\n");
}
export function loadDelivery(root:string,pmRoot=detectPmRoot(root)) {
  const pm=resolve(root,pmRoot), base=realpathSync(root);
  if((pm!==resolve(root)&&!beneath(resolve(root),pm)) || (existsSync(pm)&&realpathSync(pm)!==base&&!beneath(base,realpathSync(pm))))throw new Error("PM root must remain within repository.");
  const product=parseProduct(readProductFiles(pm));
  return {product,view:inspectDelivery(root,product.requirements)};
}

if(import.meta.main){
  try{
    const [mode="status",...args]=process.argv.slice(2);
    const option=(flag:string)=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
    const root=resolve(option("--root")??process.cwd()), id=args[0];
    const {product,view}=loadDelivery(root,option("--pm-root"));
    const print=(v:unknown)=>console.log(JSON.stringify(v,null,2));
    if(mode==="status")print(view);
    else if(mode==="report")process.stdout.write(deliveryReport(view));
    else if(mode==="check"){print(view.findings);if(view.findings.length)process.exitCode=1;}
    else if(mode==="gate"&&id&&rid.test(id)){const errors=deliveryGate(view,id);print({item:id,adopted:view.adopted,errors});if(errors.length)process.exitCode=1;}
    else if(mode==="impact"&&id&&(product.requirements.some(r=>r.id===id)||view.artifacts.some(a=>a.id===id)))print(deliveryImpact(view,product.requirements,id));
    else {console.error("Usage: delivery.ts status|check|report|gate R-NNN|impact PS-NNN/DA-NNN [--root DIR] [--pm-root DIR]");process.exitCode=2;}
  }catch(e){console.error(String(e));process.exitCode=2;}
}
