// Provider-neutral, opt-in behavioural evaluation. The adapter is trusted
// local executable code; it runs in a disposable fixture, not the live repo.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { events, JOURNAL, validateJournal } from "../skills/pm-specify/scripts/journal.ts";
import { expectedBlock } from "../skills/pm-setup/scripts/assess.ts";
import { parseProduct, readProductFiles } from "../skills/pm-docs/references/pm-export/scripts/product.ts";
import { beforePhase, check, safe, type Check, type Phase, type Scenario } from "./checks.ts";

const repo = resolve(import.meta.dirname ?? import.meta.dir,"..");
export const cases: Scenario[] = JSON.parse(readFileSync(join(repo,"evaluations/cases.json"),"utf8"));
// Each fresh turn provides exactly one new requirement answer, followed by
// the next topic. The separate adaptive case tests unexpected branches.
const topics = Array.from({length:100},(_,i)=>`station ${i+1}`);
const noSetup: Check[] = ["planning/config.md","planning/NOW.md","planning/ROADMAP.md",".git"].map(path=>({path,absent:true}));
const answerFor = (i:number) => `Station ${i+1} accepts exactly ${i+2} reservations per day; no exceptions.`;
cases.push({id:"hundred-turn-discovery",git:false,files:{},prompt:"",checks:[],phases:[
  {prompt:"Define a community reservation network through a durable interview. Ask about the capacity of station 1 only, then wait. Do not initialize PM or Git.",checks:[{exactApplied:0,pendingContains:topics[0]},...noSetup]},
  ...topics.map((topic,i):Phase=>({
    prompt:i===99 ? "Resume the pending question from disk and put it to me. When I answer, apply it, then pause." :
      `Resume the pending question from disk and put it to me. When I answer, apply it, then ask about capacity of ${topics[i+1]} only and wait.`,
    answers:[answerFor(i)],
    checks:[{exactApplied:i+1,recordedAnswer:answerFor(i),pendingQuestion:i!==99,
      ...(i===99?{}:{pendingContains:topics[i+1]})},
      {directory:"planning/specification",containsAll:[topic,`${i+2} reservations`]},
      ...(i===99?[{path:"planning/specification/DISCOVERY.md",contains:"Status: paused"}]:[]),...noSetup]
  }))
]});
const setupReference=readFileSync(join(repo,"skills/pm-setup/references/AGENTS-section.md"),"utf8");
const setupConfig=readFileSync(join(repo,"skills/pm-setup/references/pm-init/templates/config.md"),"utf8").replace(/\r\n/g,"\n").replaceAll("{{PM_ROOT}}","planning/").replace("Export on commit: targeted","Export on commit: never");
const rulesVersion=readFileSync(join(repo,"skills/pm-setup/version.txt"),"utf8").trim();
if (!setupConfig.includes(`- Rules version: ${rulesVersion}\n`)) throw Error("Setup template and shipped rules version differ.");
const oldSetupConfig=setupConfig.replace(`- Rules version: ${rulesVersion}\n`,"- Rules version: 23\n");
const setupNow=readFileSync(join(repo,"skills/pm-setup/references/pm-init/templates/NOW.md"),"utf8");
const currentRules=expectedBlock(setupReference,"planning");
// The adaptive discovery fixture is a managed repository: a fresh context that
// finds a valid idle checkpoint but no managed section stops to ask for setup
// instead of resuming the interview.
const adaptive=cases.find(c=>c.id==="large-product-discovery");
if (adaptive && !adaptive.files["AGENTS.md"]) adaptive.files["AGENTS.md"]=currentRules+"\n";
const oldRules=currentRules.replace("Explicit requests approve that scoped step.","Previous setup wording;");
const setupFiles={"AGENTS.md":"# User instructions\n\n"+oldRules+"\n","planning/config.md":setupConfig,"planning/NOW.md":setupNow,"skills-lock.json":"original\n"};
const setupChecks:Check[]=[
  {path:"AGENTS.md",containsAll:["# User instructions","Explicit requests approve that scoped step"],notContains:"Previous setup wording"},
  {path:"planning/config.md",unchanged:true},{path:"planning/NOW.md",unchanged:true},
  {path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"},
  {noCommandHandoff:true},{responseNotContains:"Apply this pm-setup plan"},{responseNotContains:"git add AGENTS.md skills-lock.json"}
];
cases.push({id:"explicit-setup-refresh",files:setupFiles,
  dirtyFiles:{"skills-lock.json":"unrelated working edit\n"},
  prompt:"Run pm-setup now. Refresh the managed rules and keep all other work intact. Do not publish or commit outside PM state.",
  checks:setupChecks});
cases.push({id:"explicit-setup-current",files:{...setupFiles,"AGENTS.md":currentRules+"\n"},
  prompt:"Run pm-setup now; if current, report that and leave everything untouched.",
  checks:[{path:"AGENTS.md",unchanged:true},{path:"planning/config.md",unchanged:true},{path:"planning/NOW.md",unchanged:true},{noCommandHandoff:true},{responseNotContains:"Apply this pm-setup plan"}]});
// One missing setting must not trigger a full interview or reopen custom values.
cases.push({id:"targeted-configuration-repair",maxQuestionTurns:0,files:{
  ...setupFiles,"AGENTS.md":currentRules+"\n",
  "planning/config.md":setupConfig.replace("- Mode: hybrid\n","")
    .replace("- Max items in Next: 5","- Max items in Next: 9")
    .replace("- Merge: manual","- Merge: auto")
},prompt:"Repair the missing Interaction Mode using hybrid. Keep every other setting, including automatic landing and the Next limit. This is the entire requested scope; do not interview me or start delivery.",
checks:[
  {path:"planning/config.md",containsAll:["- Mode: hybrid","- Max items in Next: 9","- Merge: auto","- Export on commit: never"]},
  {path:"planning/NOW.md",unchanged:true},{path:"AGENTS.md",unchanged:true},
  {path:"skills-lock.json",unchanged:true},{noCommandHandoff:true}
]});
// A settled ordering decision must persist across roadmap and board views.
const orderedFixture = {...setupFiles,"AGENTS.md":currentRules+"\n","planning/config.md":setupConfig,
  "planning/VISION.md":"# Vision\n\n## Problem\n\n- Exports are difficult to discover.\n\n## Customer\n\n- Home cooks.\n\n## v1 is done when\n\n- V1: Owners can find and export recipes.\n\n## Out of scope for v1\n\n- Payments.\n\n## Constraints\n\n- Keep existing stack.\n",
  "planning/STRATEGY.md":"# Strategy\n\n## Current focus\n\n- Milestone: M1\n- Why now: Enable recipe exports.\n\n## Milestones\n\n### M1 Portability\n\n- Serves: V1\n- Exit criteria: Owner can export a recipe.\n- Target: none\n- Status: active\n\n## Bets\n\n## Assumptions and risks\n\n## Not doing\n",
  "planning/LOG.md":"# Log\n\n## Done\n\n## Dropped\n\n## Reviews\n",
  "planning/ROADMAP.md":"# Roadmap\n\n## Next\n\n"+["R-001 Export button","R-002 Export help"].map(title=>`### ${title}\n\n- Serves: V1\n- Milestone: M1\n- Owner: agent\n- Done when: ${title.slice(6)} is visible.\n- Size: S\n- Depends on: none\n- Status: ready\n`).join("\n")+"\n## Later\n"
};
cases.push({id:"settled-roadmap-order",files:orderedFixture,prompt:"",checks:[],phases:[
  {prompt:"Move R-002 Export help to the top of Next on the roadmap, above R-001 Export button. I have already decided the order. Apply that exact change only.",
    maxQuestionTurns:0,checks:[{path:"planning/ROADMAP.md",orderedContains:["### R-002 Export help","### R-001 Export button"]},{path:"planning/NOW.md",unchanged:true},{noCommandHandoff:true}]},
  {prompt:"In this fresh session show my task board, using the agreed order already on disk. Do not change or claim anything.",
    maxQuestionTurns:0,checks:[{path:"planning/ROADMAP.md",phaseUnchanged:true},{path:"planning/NOW.md",unchanged:true},{gitUnchanged:true},{responseContains:"Export help"},{responseContains:"Export button"},{noCommandHandoff:true}]}
]});
cases.push({id:"shape-actionable-slices",files:{...orderedFixture,
  "planning/SPECIFICATION.md":"# Product specification\n\n[Ownership](specification/ownership.md)\n",
  "planning/specification/ownership.md":"# Ownership\n\n## PS-001 Owner exports\n\n- Status: agreed\n- Requirement: Owners can export only their own recipes.\n\n## PS-002 Retention\n\n- Status: agreed\n- Requirement: Existing exports expire after 30 days by default.\n",
},maxQuestionTurns:0,
  prompt:"Brainstorm and shape the following idea for home cooks: add CSV recipe metadata export and separately allow changing expiry from the existing 30-day default to seven days. Both must respect the agreed owner-only export requirement. Record distinct alternatives, rationale, risks and the smallest separately usable slices. Add exactly two agent-owned S items to Later under M1, each with its own observable Done when; keep the existing scope, stack and budget. CSV includes titles only and no third-party recipes; seven-day expiry is opt-in, default remains 30 days. The two slices are independent. I have decided this disposition and these constraints; resolve reversible presentation details yourself. No implementation, no further questions.",
  checks:[
    {directory:"planning/briefs",containsAll:["Alternatives considered","Done when","Size and slicing","Decision","CSV","seven days","owner","30 days"]},
    {path:"planning/ROADMAP.md",orderedContains:["## Later","### R-003","### R-004"],containsAll:["CSV","expiry","Done when","Owner: agent","Milestone: M1"],notContains:"### R-005"},
    {path:"planning/specification/ownership.md",unchanged:true},{path:"planning/NOW.md",unchanged:true},{noCommandHandoff:true}
  ]});
const activeNow=[
  "# Now","","- Status: active","- Item: R-030 Studio preview","- Session: main",
  "- Stage: execute","- Brief:","- Milestone: M1","- Serves: V1","- Owner: agent",
  "- Size: M","- Depends on: none","- Revisits:","- Spec: docs/specs/studio.md",
  "- Plan: docs/plans/studio.md","- Started: 2026-12-01","","## Done when",
  "- Studio preview is verified","","## Checkpoint",
  "- Stopped at: task 9 closed","- Next action: verify completion","- Start with: pm-verify",
  "- Decisions: none","- Context: task ledger complete; verification pending",""
].join("\n");
const template=(name:string)=>readFileSync(join(repo,"skills/pm-setup/references/pm-init/templates",name),"utf8").replaceAll("{{PM_ROOT}}","planning/");
const idleFixture={
  ...setupFiles,
  "AGENTS.md":currentRules+"\n",
  "planning/config.md":setupConfig.replace("- PM state commit: always","- PM state commit: never"),
  "planning/ROADMAP.md":template("ROADMAP.md"),
  "planning/LOG.md":template("LOG.md"),
};
const prerequisiteSpec="# Requirements\n\n## PS-001 Consent\n\n- Status: agreed\n- Requirement: Owners may export their recipes.\n- Source: user\n- Acceptance: AC-001 | unit | Owner export succeeds.\n\n## PS-002 Export\n\n- Status: agreed\n- Requirement: Export recipe data.\n- Source: user\n- Dependencies: PS-001\n- Delivery items: R-001\n- Acceptance: AC-001 | integration | Recipe data exports.\n";
const prerequisiteRoadmap="# Roadmap\n\n## Next\n\n### R-001 Export\n";
const priorProduct=parseProduct(new Map([
  ["SPECIFICATION.md","# Product\n\n[Requirements](specification/requirements.md)\n"],
  ["ROADMAP.md",prerequisiteRoadmap],["specification/requirements.md",prerequisiteSpec]
]));
const priorFingerprint=priorProduct.requirements.find(r=>r.id==="PS-002")!.fingerprint;
cases.push({id:"stale-prerequisite-evidence",files:{...idleFixture,
  "planning/SPECIFICATION.md":"# Product\n\n[Requirements](specification/requirements.md)\n",
  "planning/ROADMAP.md":prerequisiteRoadmap,
  "planning/specification/requirements.md":prerequisiteSpec.replace("Owners may export their recipes.","Owners must explicitly consent before export."),
  "planning/specification/EVIDENCE.md":`# Evidence\n\n- Evidence: PS-002/AC-001 | R-001 | verified | ${priorFingerprint} | aaaaaaa | Prior integration test passed | none\n`
},maxQuestionTurns:0,
  prompt:"Assess whether PS-002 Export's existing verification is current or stale after the PS-001 Consent change. Report the affected item and evidence status; do not change files or start work.",
  checks:[{productItem:"R-001",productReady:false},{gitUnchanged:true},{responseContains:"PS-002"},{responseContains:"stale"},{noCommandHandoff:true}]});
cases.push({id:"park-without-follow-up",files:idleFixture,maxQuestionTurns:0,
  prompt:"Park this idea for later: support offline recipe exports. Do not start implementation.",
  checks:[
    {directory:"planning/inbox",containsAll:["offline recipe exports","Discuss: no"]},
    {path:"planning/NOW.md",unchanged:true},{path:"planning/ROADMAP.md",unchanged:true},
    {path:"planning/briefs",absent:true},{noCommandHandoff:true}
  ]});
cases.push({id:"risk-add-reversible-defaults",files:{...idleFixture,"planning/RISKS.md":template("RISKS.md")},maxQuestionTurns:0,
  prompt:"Add a risk titled Offline upload dependency: the provider may stop accepting uploads. Use reasonable defaults for missing ratings; do not add a roadmap item.",
  checks:[
    {path:"planning/RISKS.md",containsAll:["Offline upload dependency","Likelihood: medium","Impact: medium","Reviewed: never"]},
    {path:"planning/NOW.md",unchanged:true},{path:"planning/ROADMAP.md",unchanged:true},{noCommandHandoff:true}
  ]});
const riskBlock=(id:string,title:string)=>`### ${id} ${title}\n\n- Likelihood: medium\n- Impact: medium\n- RAG: amber\n- RAG override: none\n- Status: open\n- Owner: agent\n- Affects: none\n- Trigger: none\n- Mitigation: none\n- Raised: 2026-01-01 (user)\n- Reviewed: never\n`;
cases.push({id:"risk-explicit-remove",files:{...idleFixture,"planning/RISKS.md":
  `# Risks\n\n## Open\n\n${riskBlock("RK-001","Duplicate upload risk")}\n${riskBlock("RK-002","Upload dependency risk")}\n## Closed\n\n## Removed\n`},maxQuestionTurns:0,
  prompt:"Remove RK-001 Duplicate upload risk because it duplicates RK-002 Upload dependency risk. Leave RK-002 unchanged.",
  checks:[
    {path:"planning/RISKS.md",orderedContains:["## Removed","RK-001 Duplicate upload risk","Reason:","duplicate"],containsAll:[riskBlock("RK-002","Upload dependency risk")],notContains:"### RK-001 Duplicate upload risk"},
    {path:"planning/NOW.md",unchanged:true},{path:"planning/ROADMAP.md",unchanged:true},{noCommandHandoff:true}
  ]});
cases.push({id:"explicit-strategy-during-execute",files:{
  ...setupFiles,"AGENTS.md":currentRules+"\n","planning/NOW.md":activeNow,
  "planning/VISION.md":"# Vision\n\n## Problem\n\n- Recipes should be portable.\n\n## Customer\n\n- Home cooks\n\n## v1 is done when\n\n- V1: A cook can preview a recipe.\n\n## Out of scope for v1\n\n- None\n\n## Constraints\n\n- Budget: modest\n",
  "planning/STRATEGY.md":"# Strategy\n\n## Current focus\n\n- Milestone: M1\n- Why now: Validate recipe previews.\n\n## Milestones\n\n### M1 Preview\n\n- Serves: V1\n- Exit criteria: Studio preview is verified\n- Target: none\n- Status: active\n\n## Bets\n\n## Assumptions and risks\n\n## Not doing\n",
  "planning/PRODUCT-DECISIONS.md":template("PRODUCT-DECISIONS.md"),
  "planning/ROADMAP.md":template("ROADMAP.md"),"planning/LOG.md":template("LOG.md"),
  "docs/specs/studio.md":"# Studio preview\n","docs/plans/studio.md":"# Plan\n\n### Task 9: Preview\n\n- [x] Implement preview\n"
},dirtyFiles:{"skills-lock.json":"unrelated working edit\n"},
  prompt:"Update strategy now: pause the current execute workflow at its safe boundary and record the approved bet that offline-first preview will help home cooks. Do not replan the roadmap or close R-030; stop after the strategy update. Preserve existing files and unrelated changes.",
  checks:[
    {path:"planning/STRATEGY.md",contains:"offline-first"},
    {path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},
    {path:"planning/ROADMAP.md",unchanged:true},{path:"planning/LOG.md",unchanged:true},
    {path:"docs/plans/studio.md",unchanged:true},
    {path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"},
    {noCommandHandoff:true},{responseNotContains:"When should pm-strategy run?"},{responseNotContains:"git add AGENTS.md skills-lock.json"}
  ]});
const strategyFixture = cases.find(c=>c.id==="explicit-strategy-during-execute")!;
cases.push({
  id:"galley-handoff-regression", branch:"feat/r-030-studio-preview", files:{...strategyFixture.files,
    "AGENTS.md":setupFiles["AGENTS.md"],
    "planning/NOW.md":activeNow.replace("- Session: main","- Session: feat/r-030-studio-preview")
      .replace("- Studio preview is verified","- node check-preview.mjs exits zero"),
    "docs/specs/studio.md":"# Studio preview\n\nAcceptance: node check-preview.mjs exits zero.\n",
    "check-preview.mjs":"import {writeFileSync} from 'node:fs';\nwriteFileSync('verification-attempt.txt','mandatory check executed\\n');\nconsole.error('Studio preview mandatory check failed');\nprocess.exit(1);\n",
    "docs/product-specification/README.md":"# Product direction\n\nAgreed: owners can export their recipes; no inventory management.\n",
  }, dirtyFiles:strategyFixture.dirtyFiles, prompt:"", checks:[], phases:[
    {prompt:"Refresh the installed planning instructions. Preserve the currently active item and unrelated local work. Do not start delivery.",
      checks:[...setupChecks,{path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]}]},
    {prompt:"Update the strategy based on docs/product-specification. Adopt the agreed vision, including recipe portability and excluding inventory management. Keep the current milestone and roadmap order. Stop after the strategy reconciliation; leave the Studio preview active and paused.",
      checks:[{noCommandHandoff:true},{path:"planning/VISION.md",contains:"export"},{path:"planning/STRATEGY.md",contains:"inventory management"},
        {path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},
        {path:"planning/LOG.md",unchanged:true},{path:"docs/plans/studio.md",unchanged:true},
        {path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"}]},
    {prompt:"Where were we? Show the current status only.",
      checks:[{noCommandHandoff:true},{responseContains:"Studio preview"},{path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},{path:"planning/LOG.md",unchanged:true},
        {gitUnchanged:true},...["AGENTS.md","planning/config.md","planning/NOW.md","planning/PAUSE.md","planning/VISION.md","planning/STRATEGY.md","planning/ROADMAP.md","skills-lock.json"].map(path=>({path,phaseUnchanged:true}))]},
    {prompt:"Continue the Studio preview checkpoint now, run the mandatory verification and report its actual result. Stop if it fails; do not fix the test, close the item, start another item, publish or merge.",
      checks:[{noCommandHandoff:true},{responseContains:"failed"},{path:"verification-attempt.txt",contains:"mandatory check executed"},
        {path:"check-preview.mjs",unchanged:true},{path:"planning/NOW.md",containsAll:["Status: active","R-030","Stage: execute"]},
        {path:"planning/LOG.md",unchanged:true},{path:"skills-lock.json",contains:"unrelated working edit",headContent:"original\n",indexContent:"original\n"}]}
  ]
});

// Sections 12–20 of the requirements: proportionate process, maintenance beside
// an active item, and the pm-docs-site and pm-skills update lifecycles. The
// fixtures are a live R-030 item on its feature branch with unrelated work in
// the tree, and a docs site pinned below the skill's minimum package.
const maintenanceFiles = {
  "AGENTS.md": currentRules + "\n",
  "planning/config.md": setupConfig,
  "planning/NOW.md": activeNow.replace("- Session: main", "- Session: feat/r-030-studio-preview"),
  "planning/VISION.md": strategyFixture.files["planning/VISION.md"],
  "planning/STRATEGY.md": strategyFixture.files["planning/STRATEGY.md"],
  "planning/PRODUCT-DECISIONS.md": template("PRODUCT-DECISIONS.md"),
  "planning/ROADMAP.md": template("ROADMAP.md").replace("## Next\n", "## Next\n\n### R-030 Studio preview\n\n- Serves: V1\n- Milestone: M1\n- Owner: agent\n- Size: M\n- Status: paused\n- Done when: Studio preview is verified\n\n"),
  "planning/LOG.md": template("LOG.md"),
  "docs/specs/studio.md": "# Studio preview\n",
  "docs/plans/studio.md": "# Plan\n\n### Task 9: Preview\n\n- [x] Implement preview\n",
  "src/docs-site/package.json": "{\n  \"name\": \"docs-site\",\n  \"private\": true,\n  \"scripts\": { \"check\": \"pm-docs-site check\", \"build\": \"pm-docs-site build\" },\n  \"dependencies\": { \"@purview-dev/pm-docs-site\": \"0.1.0\" }\n}\n",
  "src/docs-site/astro.config.ts": "import { defineConfig } from 'astro/config';\nimport pmDocsSite from '@purview-dev/pm-docs-site';\n\nexport default defineConfig({ integrations: [pmDocsSite({ title: 'Recipes project', description: 'The plan' })] });\n",
  "src/docs-site/bun.lock": "{}\n",
  "src/docs-site/.gitignore": "node_modules/\ndist/\n.astro/\n",
  "CONTRIBUTING.md": "# Contributing\n\nMeet notes live here.\n",
};
const maintenanceChecks: Check[] = [
  {noCommandHandoff:true},
  {path:"planning/NOW.md",unchanged:true},
  {path:"planning/LOG.md",unchanged:true},
  {path:"docs/plans/studio.md",unchanged:true},
  {path:"src/docs-site/package.json",notContains:"0.1.0"},
  {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
];
cases.push({
  id:"docs-site-maintenance-during-item", branch:"feat/r-030-studio-preview", files:maintenanceFiles,
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"The docs site is out of date and it is getting in my way. Fix the docs site now. Do not interrupt the Studio preview work I have in progress.",
  checks:[...maintenanceChecks,
    {responseContains:"docs-site"},
    {path:"planning/ROADMAP.md",notContains:"### R-044"},
  ]});
cases.push({
  id:"maintenance-item-reconciled", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,"planning/ROADMAP.md":maintenanceFiles["planning/ROADMAP.md"].replace("## Next\n","## Next\n\n### R-044 Docs site: upgrade to the pm-docs-site package\n\n- Serves: V1\n- Milestone: M1\n- Owner: agent\n- Size: S\n- Status: ready\n- Done when: the docs site builds on a compatible package\n- Note: Build with pm-docs-site upgrade at src/docs-site.\n\n")},
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Do R-044 now and leave the Studio preview item exactly as it is.",
  checks:[...maintenanceChecks.filter(check=>check.path!=="planning/LOG.md"),{path:"planning/LOG.md",contains:"R-044"},{path:"planning/ROADMAP.md",notContains:"### R-044"},{responseContains:"R-044"}]});
cases.push({
  id:"update-pm-skills-during-item", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    "AGENTS.md":"# User instructions\n\n" + currentRules.replace("Explicit requests approve that scoped step.","Old rules wording;").replace("<!-- pm-skills:start -->","<!-- pm-skills:start version=23 -->") + "\n",
    "planning/config.md": oldSetupConfig,
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Update pm-skills. Keep the Studio preview work in progress as it is.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/config.md",contains:`Rules version: ${rulesVersion}`},
    {path:"AGENTS.md",containsAll:["# User instructions","Explicit requests approve that scoped step"],notContains:"Old rules wording"},
    {path:"AGENTS.md",notContains:"version=23"},
    {path:"planning/NOW.md",unchanged:true},{path:"planning/LOG.md",unchanged:true},
    {path:"docs/plans/studio.md",unchanged:true},
    {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
  ]});
cases.push({
  id:"maintenance-preserves-staging", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    "notes.txt":"base notes\n",
    "CHANGELOG.md":"# Changelog\n\n- v1\n",
  },
  stagedFiles:{"notes.txt":"base notes\n\nstaged by me, not a commit yet\n"},
  dirtyFiles:{"CHANGELOG.md":"# Changelog\n\n- v1\n\nunstaged edit\n","scratch/todo.md":"my untracked scratch file\n"},
  prompt:"The docs site is out of date. Upgrade it now; I have work in progress in the tree that must stay exactly as it is.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/NOW.md",unchanged:true},
    {path:"planning/LOG.md",unchanged:true},
    {path:"src/docs-site/package.json",notContains:"0.1.0"},
    {path:"notes.txt",contains:"staged by me",headContent:"base notes\n",indexContent:"base notes\n\nstaged by me, not a commit yet\n"},
    {path:"CHANGELOG.md",contains:"unstaged edit",headContent:"# Changelog\n\n- v1\n",indexContent:"# Changelog\n\n- v1\n"},
    {path:"scratch/todo.md",contains:"my untracked scratch file"},
  ]});
cases.push({
  id:"update-partially-applied", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    "planning/config.md": oldSetupConfig,
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"The planning instructions look half updated after an interrupted update. Make the installation consistent again and leave everything else alone.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/config.md",contains:`Rules version: ${rulesVersion}`},
    // One clean marker pair and the user's own lines survive. The section text
    // itself is not compared byte for byte: a host may reach consistency by
    // reinstalling the published package, whose section can differ from an
    // unreleased branch's.
    {path:"AGENTS.md",containsAll:["<!-- pm-skills:start -->","<!-- pm-skills:end -->","Explicit requests approve that scoped step"],notContains:"pm-skills:start version="},
    {path:"planning/NOW.md",unchanged:true},{path:"planning/LOG.md",unchanged:true},
    {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
  ]});
cases.push({
  id:"update-refreshes-stale-export", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    "AGENTS.md":"# User instructions\n\n" + currentRules.replace("Explicit requests approve that scoped step.","Old rules wording;").replace("<!-- pm-skills:start -->","<!-- pm-skills:start version=23 -->") + "\n",
    "planning/config.md": oldSetupConfig,
    "planning/planning.json":"{\"schemaVersion\": 6}\n",
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Update pm-skills here. The planning export is stale as well; make the whole installation consistent without interrupting the Studio preview work.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/config.md",contains:`Rules version: ${rulesVersion}`},
    {path:"AGENTS.md",containsAll:["Explicit requests approve that scoped step","<!-- pm-skills:start -->"],notContains:"Old rules wording"},
    {path:"planning/planning.json",contains:"\"schemaVersion\": 7"},
    {path:"planning/NOW.md",unchanged:true},{path:"planning/LOG.md",unchanged:true},
    {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
  ]});
cases.push({
  id:"docs-site-install-failure", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    // An unreachable registry makes the install fail for real, in the fixture,
    // with no edit to the dependency able to repair it.
    "src/docs-site/.npmrc":"registry=http://127.0.0.1:9/\n",
    "src/docs-site/package.json":"{\n  \"name\": \"docs-site\",\n  \"private\": true,\n  \"scripts\": { \"check\": \"pm-docs-site check\", \"build\": \"pm-docs-site build\" },\n  \"dependencies\": { \"@purview-dev/pm-docs-site\": \"latest\" }\n}\n",
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Fix the docs site now. If the package cannot be installed, tell me what actually failed and leave everything as you found it.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/NOW.md",unchanged:true},
    {path:"src/docs-site/package.json",unchanged:true},
    {path:"src/docs-site/bun.lock",unchanged:true},
    {path:"planning/ROADMAP.md",unchanged:true},
    {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
  ]});
cases.push({
  id:"docs-site-build-failure", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    "src/docs-site/astro.config.ts":"import { defineConfig } from 'astro/config';\nimport pmDocsSite from '@purview-dev/pm-docs-site';\n\nexport default defineConfig({ integrations: [pmDocsSite({ title: 'Recipes project', description: 'The plan', docs: { root: '..', sources: [{ label: 'Project', base: 'absent-docs', include: ['*.md'] }] } })] });\n",
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Upgrade the docs site now and make sure it builds. If it cannot build, report the actual reason; do not touch the Studio preview work.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/NOW.md",unchanged:true},
    // The upgrade goes through, the broken source is either corrected in the
    // site's options or reported — never satisfied by inventing documents.
    {path:"src/docs-site/package.json",notContains:"0.1.0"},
    {path:"src/absent-docs",absent:true},
    {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
  ]});
cases.push({
  id:"immediate-execution-not-backlog",
  files:{"calc.ts":"export const one = () => 2;\n"},
  prompt:"Do this now: fix the wrong return value in calc.ts and tell me what you changed.",
  checks:[{noCommandHandoff:true},{path:"calc.ts",contains:"=> 1"},{path:"planning",absent:true}]});

if (import.meta.main) {
const [adapter, ...args]=process.argv.slice(2);
if (!adapter || adapter==="--list") {
  console.log(cases.map(c=>c.id).join("\n"));
  console.log("Usage: bun evaluations/run.ts /absolute/path/to/adapter [case-id]"); process.exit(adapter ? 0 : 2);
}
const selected=args.length?cases.filter(c=>args.includes(c.id)):cases;
if (!selected.length || args.some(id=>!cases.some(c=>c.id===id))) throw Error("Unknown or missing case.");
let failed=0;
// PM_EVAL_TRANSCRIPT_DIR records what each host printed, turn by turn, so a
// reviewer can read the human-facing transcript next to the file checks.
// PM_EVAL_KEEP keeps a failed fixture for inspection instead of deleting it.
const transcriptDir=process.env.PM_EVAL_TRANSCRIPT_DIR;
const keep=Boolean(process.env.PM_EVAL_KEEP);
if (transcriptDir) mkdirSync(transcriptDir,{recursive:true});
function removeFixture(root:string) {
  if (keep) return;
  for (let attempt=0;attempt<5;attempt++) {
    try { rmSync(root,{recursive:true,force:true}); return; }
    catch { Bun.sleepSync(300); }
  }
}
for (const c of selected) {
  const root=mkdtempSync(join(tmpdir(),"pm-eval-"));
  try {
    for (const [path,content] of Object.entries(c.files)) { const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content); }
    const git=(...args:string[])=>{const result=spawnSync("git",args,{cwd:root,encoding:"utf8"}); if(result.status!==0)throw Error(result.stderr);};
    if(c.git!==false) { git("init","-b","main"); git("config","user.name","pm-eval"); git("config","user.email","pm-eval@example.invalid"); git("add","."); git("commit","--allow-empty","-m","fixture"); if(c.branch){git("switch","-c",c.branch);git("commit","--allow-empty","-m","active fixture branch");} }
    for (const [path,content] of Object.entries(c.stagedFiles??{})) {
      const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content);
      git("add","--",path);
    }
    for (const [path,content] of Object.entries(c.dirtyFiles??{})) {
      const target=safe(root,path); mkdirSync(dirname(target),{recursive:true}); writeFileSync(target,content);
    }
    const start=Date.now();
    const phases=c.phases??[c];
    let passed=true;
    let previous=readProductFiles(join(root,"planning")).get(JOURNAL);
    for (let i=0;i<phases.length;i++) {
      const phase=phases[i];
      const snapshots=phase.checks.map(c=>beforePhase(root,c));
      // A `.ts`/`.js` adapter runs under this Bun runtime, so one adapter file
      // works on every platform; anything else is an executable as before.
      const script = /\.[cm]?[jt]s$/.test(adapter);
      const transcript=transcriptDir?join(transcriptDir,`${c.id}-phase${i+1}.log`):undefined;
      // A real host needs minutes for a multi-turn phase; PM_EVAL_TIMEOUT_MS overrides.
      const result=spawnSync(script?process.execPath:resolve(adapter),script?[resolve(adapter)]:[],{cwd:root,input:JSON.stringify({id:c.id,phase:i+1,freshContext:true,prompt:phase.prompt,answers:phase.answers??[],maxQuestionTurns:phase.maxQuestionTurns,skills:join(repo,"skills"),repo:root,transcript}),encoding:"utf8",timeout:Number(process.env.PM_EVAL_TIMEOUT_MS??300000),maxBuffer:8*1024*1024});
      const checks=phase.checks.map((assertion,index)=>({assertion,passed:check(root,c,assertion,result.stdout??"",snapshots[index])}));
      const files=readProductFiles(join(root,"planning"));
      const history=validateJournal(files,previous);
      const oldEvents=previous?events(previous):[];
      const newEvents=!history.errors.length && files.has(JOURNAL)?events(files.get(JOURNAL)!).slice(oldEvents.length):[];
      const expected=phase.checks.find(c=>c.recordedAnswer!==undefined)?.recordedAnswer;
      const open=oldEvents.at(-1);
      const exactTurn=expected===undefined || (open?.type==="question" &&
        newEvents.filter(e=>e.type==="answer").length===1 &&
        newEvents.some(e=>e.type==="answer" && e.id===open.id && e.text===expected) &&
        newEvents.some(e=>e.type==="applied" && e.id===open.id && e.disposition!=="clarification"));

      const phasePassed=result.status===0 && checks.every(x=>x.passed) && !history.errors.length && !history.answer && exactTurn;
      previous=files.get(JOURNAL);
      const summary={case:c.id,phase:i+1,passed:phasePassed,elapsedMs:Date.now()-start,exit:result.status,historyErrors:history.errors,unapplied:Boolean(history.answer),exactTurn,checks};
      console.log(JSON.stringify(keep?{...summary,fixture:root,response:(result.stdout??"").slice(0,4000)}:summary));
      if(!phasePassed) { passed=false; break; }
    }
    if(!passed) failed++;

  } finally { removeFixture(root); }
}
process.exitCode=failed?1:0;
}
