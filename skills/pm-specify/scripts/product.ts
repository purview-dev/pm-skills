// Read-only commands. Exit 1 for gate errors, 2 for invalid usage.
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { inspectDelivery, deliveryGate } from "../../pm-setup/scripts/delivery.ts";
import { detectPmRoot } from "../../pm-docs/references/pm-export/scripts/planning.ts";
import { diffRequirements, gate, impact, itemContext, nextRequirementId, parseProduct, readProductFiles } from "../../pm-docs/references/pm-export/scripts/product.ts";

const [mode = "status", id, ...rest] = process.argv.slice(2);
const args = [id, ...rest].filter((x): x is string => x !== undefined);
const option = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args[i+1]; };
const root = resolve(option("--root") ?? process.cwd());
const folder = resolve(root, option("--pm-root") ?? detectPmRoot(root));
const product = parseProduct(readProductFiles(folder));
const output = (value: unknown) => console.log(JSON.stringify(value,null,2));
if (mode === "status" || mode === "analyse") output(product);
else if (mode === "context" && id && /^R-\d{3,}$/.test(id)) output(itemContext(product.requirements,id));
else if (mode === "diff" && option("--against")) output(diffRequirements(parseProduct(readProductFiles(resolve(option("--against")!))).requirements,product.requirements));
else if (mode === "next-id") console.log(nextRequirementId(product.requirements));
else if (mode === "impact" && id && product.requirements.some(r=>r.id===id)) output(impact(product.requirements,id));
else if (mode === "gate" && id && /^R-\d{3,}$/.test(id)) {
  const view=inspectDelivery(resolve(option("--delivery-root") ?? root),product.requirements);
  const errors = [...gate(product,id,option("--revision")), ...deliveryGate(view,id)];
  if (existsSync(resolve(root,"delivery.json")) && !view.adopted) errors.push("Adopted delivery.json missing from item worktree; restore it before verification.");
  output({item:id,errors}); if (errors.length) process.exitCode=1;
} else { console.error("Usage: product.ts status|analyse|next-id|impact PS-NNN|context R-NNN|diff --against PM_DIR|gate R-NNN [--root DIR] [--pm-root DIR] [--revision SHA] [--delivery-root ITEM_WORKTREE]"); process.exitCode=2; }
