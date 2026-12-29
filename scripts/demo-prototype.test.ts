import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { demo, demoTokenCss } from "./demo-token-css.ts";
import { begin, initialState, presentation, resolveRequest } from "../examples/demo/public/delivery-prototype/state.mjs";

test("waitlist flow: join, reject duplicate request, leave",()=>{
  const pending=begin(initialState,"join");
  expect(presentation(pending)).toMatchObject({disabled:true,label:"Joining…"});
  expect(begin(pending,"join")).toBe(pending);
  const joined=resolveRequest(pending,true);
  expect(presentation(joined)).toMatchObject({disabled:false,label:"Leave waitlist",status:"You are on the waitlist."});
  expect(begin(joined,"join")).toBe(joined);
  expect(resolveRequest(begin(joined,"leave"),true)).toEqual(initialState);
});
test("failed requests retain membership and allow recovery",()=>{
  const failed=resolveRequest(begin(initialState,"join"),false);
  expect(failed.joined).toBe(false);
  expect(presentation(failed).error).toContain("Try again");
  const joined=resolveRequest(begin(failed,"join"),true);
  const leaveFailed=resolveRequest(begin(joined,"leave"),false);
  expect(leaveFailed.joined).toBe(true);
  expect(resolveRequest(begin(leaveFailed,"leave"),true)).toEqual(initialState);
});
test("rendered prototype CSS is derived from canonical tokens and has accessible semantics",()=>{
  const folder=join(demo,"public/delivery-prototype");
  expect(readFileSync(join(folder,"tokens.css"),"utf8").trim().replace(/\r\n/g,"\n")).toBe(demoTokenCss().trim());
  const html=readFileSync(join(folder,"index.html"),"utf8");
  for(const fragment of ['<html lang="en"','role="status"','aria-live="polite"','role="alert"','<button id="action" type="button"','<label><input type="checkbox"'])expect(html).toContain(fragment);
  expect(readFileSync(join(folder,"styles.css"),"utf8")).toContain(":focus-visible");
});
