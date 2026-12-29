import { readFileSync } from "node:fs";
import { join } from "node:path";
export const demo = join(import.meta.dir,"../examples/demo");
export function demoTokenCss(): string {
  const t=JSON.parse(readFileSync(join(demo,"docs/delivery/tokens.json"),"utf8"));
  return "/* Generated from docs/delivery/tokens.json. Do not edit. */\n:root {\n"+
    Object.entries(t.color).filter(([key])=>!key.startsWith("$")).map(([key,token])=>{
      const v=(token as {$value:any}).$value;
      return "  --"+key+": "+(typeof v==="string" ? "var(--"+v.replace(/^\{color\.([^}]+)\}$/,"$1")+")" : "rgb("+v.components.map((n:number)=>Math.round(n*255)).join(" ")+")")+";";
    }).join("\n")+"\n  --space-medium: "+t.space.medium.$value.value+t.space.medium.$value.unit+";\n}\n";
}
if(import.meta.main)process.stdout.write(demoTokenCss());
