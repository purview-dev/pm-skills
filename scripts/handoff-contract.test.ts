import { expect, test } from "bun:test";
import { commandHandoff, handoffContractErrors } from "./handoff-contract.ts";

test("rejects legacy public templates but preserves checkpoint and CLI documentation",()=>{
  const file=(text:string)=>[{path:"skills/example/SKILL.md",text}];
  expect(handoffContractErrors(file("## Output\n\n```markdown\n## Do this next\n1. Run pm-next\n```"))).not.toEqual([]);
  expect(handoffContractErrors(file("## Next\n\n- Start with: pm-resume\n"))).not.toEqual([]);
  expect(handoffContractErrors(file("## Next\n\n- Run pm-ship\n"))).not.toEqual([]);
  expect(handoffContractErrors(file("## Checkpoint\n- Start with: pm-verify\n## Next\n\n- Verification pending\n"))).toEqual([]);
});
test("catches the Galley regression and variants without mistaking verification evidence for a dispatch",()=>{
  for (const response of [
    "Do this next\n1. Close R-030.\n- Start with: pm-checkpoint done",
    "## Next\n1. Run pm-next to start R-017.",
    "You must invoke `pm-resume`.",
    "Please run npx skills update.",
    "Setup finished. Now run pm-resume."
  ]) expect(commandHandoff(response)).toBe(true);
  for (const response of [
    "Strategy updated. R-030 remains paused. No delivery was started.",
    "I ran pm-verify; the mandatory test failed.",
    "May I resume the Studio preview verification?",
    "Please authenticate to GitHub; I will open the approved PR after sign-in.",
    "The checkpoint records pm-checkpoint done, but verification is outstanding."
  ]) expect(commandHandoff(response)).toBe(false);
});
