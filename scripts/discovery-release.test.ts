import { expect, test } from "bun:test";
import { required, verifyEvidence, inputDigest } from "../evaluations/release-gate.ts";

test("release requires complete passing discovery evidence for two distinct hosts and exact inputs",()=>{
  const results=Object.entries(required).flatMap(([id,count])=>Array.from({length:count},(_,i)=>({case:id,phase:i+1,passed:true})));
  const evidence={digest:"current",hosts:[{host:"host-a",results},{host:"host-b",results}]};
  expect(verifyEvidence(evidence,"current")).toBe(true);
  expect(verifyEvidence(evidence,"changed")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:evidence.hosts.slice(0,1)},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],evidence.hosts[0]]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],{host:"host-b",results:results.slice(1)}]},"current")).toBe(false);
  expect(verifyEvidence({...evidence,hosts:[evidence.hosts[0],{host:"host-b",results:[...results.slice(1),results[1]]}]},"current")).toBe(false);
  expect(inputDigest()).toMatch(/^[0-9a-f]{64}$/);
});
