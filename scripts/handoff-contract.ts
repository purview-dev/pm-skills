// Static guard against regressing public next-action templates. The
// checkpoint format deliberately retains its internal Start with field.
export type Instruction = {path: string; text: string};
export function handoffContractErrors(files: Instruction[]): string[] {
  const errors: string[] = [];
  for (const {path,text} of files) {
    const normalized = text.replace(/\r\n/g,"\n");
    if (/^## Do this next\s*$/mi.test(normalized))
      errors.push(`${path}: legacy user-action heading`);
    for (const block of normalized.matchAll(/^## Next\s*\n([\s\S]*?)(?=^## |^```|(?![\s\S]))/gm)) {
      if (/\bStart with\s*:|\b(?:run|invoke|execute|call)\s+`?pm-[\w-]+|\bnpx skills\b/i.test(block[1]!))
        errors.push(`${path}: public Next template delegates an internal command`);
    }
  }
  return errors;
}

// Behavioural assertions inspect the assistant's user-facing final response,
// not internal tool calls or checkpoint documents. Evidence such as "ran
// pm-verify" is fine; direct command instructions are not.
export function commandHandoff(response: string): boolean {
  return /^\s*(?:#{1,6}\s+)?Do this next\b|^\s*(?:[-*]|\d+\.)?\s*Start with\s*:\s*[`*]*(?:@?pm-[\w-]+|(?:bunx?|npx|git)\b)|(?:^|[.!?;:\n]|\|)\s*(?:[-*]|\d+[.)])?\s*(?:\*\*)?(?:(?:please|then|now)\s+)*(?:run|invoke|execute|call|type|use)\s+(?:\*\*)?[`]*(?:@?pm-[\w-]+|(?:bunx|npx)\s+skills\b)|\byou (?:must|need to|should|can)\s+(?:run|invoke|execute|call|type|use)\s+[`]*(?:@?pm-[\w-]+|(?:bunx|npx)\s+skills\b)/im.test(response);
}
