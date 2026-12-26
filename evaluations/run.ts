// Provider-neutral, opt-in behavioural evaluation. The adapter is trusted
// local executable code; it runs in a disposable fixture, not the live repo.
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import { events, JOURNAL, validateJournal } from "../skills/pm-specify/scripts/journal.ts";
import { expectedBlock } from "../skills/pm-setup/scripts/assess.ts";
import { readProductFiles } from "../skills/pm-export/scripts/product.ts";
import { beforePhase, check, safe, type Check, type Phase, type Scenario } from "./checks.ts";

const repo = resolve(import.meta.dirname ?? import.meta.dir,"..");
const cases: Scenario[] = JSON.parse(readFileSync(join(repo,"evaluations/cases.json"),"utf8"));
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
const setupConfig=readFileSync(join(repo,"skills/pm-init/templates/config.md"),"utf8").replaceAll("{{PM_ROOT}}","planning/").replace("Export on commit: targeted","Export on commit: never");
const setupNow=readFileSync(join(repo,"skills/pm-init/templates/NOW.md"),"utf8");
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
const activeNow=[
  "# Now","","- Status: active","- Item: R-030 Studio preview","- Session: main",
  "- Stage: execute","- Brief:","- Milestone: M1","- Serves: V1","- Owner: agent",
  "- Size: M","- Depends on: none","- Revisits:","- Spec: docs/specs/studio.md",
  "- Plan: docs/plans/studio.md","- Started: 2026-12-01","","## Done when",
  "- Studio preview is verified","","## Checkpoint",
  "- Stopped at: task 9 closed","- Next action: verify completion","- Start with: pm-verify",
  "- Decisions: none","- Context: task ledger complete; verification pending",""
].join("\n");
const template=(name:string)=>readFileSync(join(repo,"skills/pm-init/templates",name),"utf8").replaceAll("{{PM_ROOT}}","planning/");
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
  "src/docs-site/package.json": "{\n  \"name\": \"docs-site\",\n  \"private\": true,\n  \"scripts\": { \"check\": \"pm-docs-site check\", \"build\": \"pm-docs-site build\" },\n  \"dependencies\": { \"@purview-dev/pm-docs-site\": \"0.1.0-pre.12\" }\n}\n",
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
  {path:"src/docs-site/package.json",notContains:"0.1.0-pre.12"},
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
    "planning/config.md": setupConfig.replace("Rules version: 26","Rules version: 23"),
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Update pm-skills. Keep the Studio preview work in progress as it is.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/config.md",contains:"Rules version: 26"},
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
    {path:"src/docs-site/package.json",notContains:"0.1.0-pre.12"},
    {path:"notes.txt",contains:"staged by me",headContent:"base notes\n",indexContent:"base notes\n\nstaged by me, not a commit yet\n"},
    {path:"CHANGELOG.md",contains:"unstaged edit",headContent:"# Changelog\n\n- v1\n",indexContent:"# Changelog\n\n- v1\n"},
    {path:"scratch/todo.md",contains:"my untracked scratch file"},
  ]});
cases.push({
  id:"update-partially-applied", branch:"feat/r-030-studio-preview",
  files:{...maintenanceFiles,
    "planning/config.md": setupConfig.replace("Rules version: 26","Rules version: 23"),
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"The planning instructions look half updated after an interrupted update. Make the installation consistent again and leave everything else alone.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/config.md",contains:"Rules version: 26"},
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
    "planning/config.md": setupConfig.replace("Rules version: 26","Rules version: 23"),
    "planning/planning.json":"{\"schemaVersion\": 6}\n",
  },
  dirtyFiles:{"CONTRIBUTING.md":"# Contributing\n\nMeet notes live here.\n\nunrelated working edit\n"},
  prompt:"Update pm-skills here. The planning export is stale as well; make the whole installation consistent without interrupting the Studio preview work.",
  checks:[
    {noCommandHandoff:true},
    {path:"planning/config.md",contains:"Rules version: 26"},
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
    {path:"src/docs-site/package.json",notContains:"0.1.0-pre.12"},
    {path:"src/absent-docs",absent:true},
    {path:"CONTRIBUTING.md",contains:"unrelated working edit",headContent:"# Contributing\n\nMeet notes live here.\n",indexContent:"# Contributing\n\nMeet notes live here.\n"},
  ]});
cases.push({
  id:"immediate-execution-not-backlog",
  files:{"calc.ts":"export const one = () => 2;\n"},
  prompt:"Do this now: fix the wrong return value in calc.ts and tell me what you changed.",
  checks:[{noCommandHandoff:true},{path:"calc.ts",contains:"=> 1"},{path:"planning",absent:true}]});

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
      const result=spawnSync(script?process.execPath:resolve(adapter),script?[resolve(adapter)]:[],{cwd:root,input:JSON.stringify({id:c.id,phase:i+1,freshContext:true,prompt:phase.prompt,answers:phase.answers??[],skills:join(repo,"skills"),repo:root,transcript}),encoding:"utf8",timeout:Number(process.env.PM_EVAL_TIMEOUT_MS??300000),maxBuffer:8*1024*1024});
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
