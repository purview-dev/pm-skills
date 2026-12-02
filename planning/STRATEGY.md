# Strategy

<!--
Written by pm-strategy, one approved section at a time. Read by pm-next,
pm-review, pm-shape, pm-discover, pm-status, pm-board, pm-roadmap, and
pm-up-next. VISION.md says what v1 is;
this file says the order of attack, the bets behind it, and the decisions
made along the way.
-->

## Current focus

- Milestone: M6 Lean agent context
- Why now: M3 is done (2026-11-27) and Next is empty. The always-loaded context grew from 21,711 to 23,500 estimated tokens between 2026-11-24 and 2026-12-01 (R-043 report), and every rules change adds to it; M6 tests the riskiest open assumption, that agents still follow rules read from reference files. Its four items (R-046, R-047, R-048, R-049) give a forecast of about 0.3 weeks at 13 items per week (52 done in the last 4 weeks / 4).

## Milestones

<!--
Ordered. Each milestone is a checkable outcome that serves V lines.

### M1 <Name>

- Serves: V1, V2
- Exit criteria: <observable check>
- Target: <YYYY-MM-DD | none>
- Status: active | planned | done (<YYYY-MM-DD>)
-->

### M1 Reproducible docs site

- Serves: V4
- Exit criteria: `npm view @purview-dev/pm-docs-site version` returns a version, `docs-site/` holds only `package.json`, `astro.config.ts`, `bun.lock`, and `.gitignore`, and `just docs-check` passes.
- Target: none
- Status: done (2026-11-24)

### M4 Recorded technical decisions

- Serves: V5
- Exit criteria: a report in `planning/research/` shows, in a scratch repository with `docs/adr/`, that `pm-adr import docs/adr/` brings its ADRs into `planning/decisions/`, that the design handoff names the ADRs and principles that apply, and that `pm-checkpoint` (`done`) refuses to close on a failing command check; and every ADR section, including a relative image, renders on its docs-site page.
- Target: none
- Status: done (2026-11-26)

### M3 Verified lifecycle guards

- Serves: V2, V3
- Exit criteria: a rehearsal report in `planning/research/` shows `pm-resume` naming the active item, stage, and next action after `/clear`, and `pm-shape` parking an idea instead of running during an active workflow.
- Target: none
- Status: done (2026-11-27)

### M6 Lean agent context

- Serves: V2
- Exit criteria: the managed section in `skills/pm-setup/references/AGENTS-section.md` is 15,000 characters or less and `just validate` fails above that, and `bun skills/pm-help/scripts/context.ts --root .` prints an `always` line at least 6,500 tokens below the 21,711 baseline in `planning/research/2026-11-24-context-baseline.md`, and a report in `planning/research/` shows the V2 and V3b probes of `planning/research/2026-11-27-m3-rehearsal.md` passing again in a fresh session after the cut.
- Target: none
- Status: active

### M5 Docs-site package 1.0.0

- Serves: V4
- Exit criteria: `npm view @purview-dev/pm-docs-site version` returns `1.0.0`, the package has a page per brief and per inbox file and a research reports view, its README holds complete user instructions for every view, and `just package-test` and `just docs-check` pass.
- Target: none
- Status: planned

### M2 Verified install and upgrade

- Serves: V1
- Exit criteria: `just validate` fails when `pm-setup`'s skill count differs from the shipped skills, and `pm-setup` run in a repository with `docs/adr/` and no `<PM root>/config.md` prints the Note that suggests `pm-adr import docs/adr/`.
- Target: none
- Status: done (2026-11-26)

## Bets

<!--
- B1: We believe <change> will <result> for <who>.
  Evidence: <what supports it>. We will know when: <signal>.
  Status: open | won | lost (<YYYY-MM-DD>)
-->

- B1: We believe shipping the docs site as a pinned, independently versioned package will make every consumer's site build the same way and upgrade with one version change, for consumers and for this repository's maintainer.
  Evidence: `skills/pm-docs-site/SKILL.md` scaffold step 5 and upgrade step 4 install the latest packages; about 40 template files are copied into each site.
  We will know when: two builds from the same `planning.json` and lockfile give byte-identical HTML, and a package upgrade changes only `package.json` and `bun.lock`.
  Status: open
- B2: We believe recording technology, principles, and ADRs, and naming the ones that apply in every design handoff, will stop agents contradicting earlier technical decisions, for maintainers of repositories that use pm-skills.
  Evidence: `planning/briefs/2026-11-22-where-do-adrs-fit.md` and `planning/briefs/2026-11-20-technology-and-engineering-principles.md` record agents contradicting earlier decisions because nothing records or points at them.
  We will know when: the M4 rehearsal report in `planning/research/` shows the design handoff naming the ADRs and principles that apply and `pm-checkpoint` (`done`) refusing a failing command check.
  Status: won (2026-11-26)
- B3: We believe rehearsing the lifecycle guards in a fresh session will show whether `pm-resume` and the Non-interruption rules hold, or exactly where they break, for solo developers who build with AI coding agents.
  Evidence: no report in `planning/research/` covers V2 or V3; the inbox bug Bare IDs in questions and feedback (major, 2026-11-24) shows guidance output failing in use.
  We will know when: R-016 Rehearse the lifecycle guards writes its report in `planning/research/`, showing `pm-resume` naming the active item, stage, and next action after `/clear`, and `pm-shape` parking an idea during an active workflow, or naming each step that failed.
  Status: won (2026-11-27)
- B4: We believe moving the upgrade notes, file formats, git rules, and the remaining shared rules out of the managed section into `pm-setup` reference files will cut every PM session's always-loaded context by at least 6,500 estimated tokens, while agents keep following those rules, for solo developers who build with AI coding agents.
  Evidence: `planning/research/2026-11-24-context-baseline.md` shows the managed section at 80% of the agent file and 47% to 68% of every session's estimate; the `always` line was 23,500 on 2026-12-01.
  We will know when: M6's exit criteria are met and no lifecycle guard that passed in `planning/research/2026-11-27-m3-rehearsal.md` fails afterwards.
  Status: open

## Assumptions and risks

<!--
- A1: <assumption or risk>. Test: <how and when it is checked>.
  Status: untested | holds | broken (<YYYY-MM-DD>)
-->

- A1: An Astro integration installed from a package can inject every plan page, so a consumer needs no page files. Test: R-008 Docs-site package: skeleton at parity renders every current page from the package.
  Status: holds (2026-11-25)
- A2: A public `@purview-dev` npm scope and a publish workflow cost GBP 0 per month. Test: R-014 Create the npm @purview-dev scope and token.
  Status: holds (2026-11-25)
- A3: Integration options and Starlight component overrides cover the customisation this repository's `docs-site/` needs. Test: R-013 Docs-site package: publish and migrate moves `docs-site/` onto the package with no copied files.
  Status: holds (2026-11-25)
- A5: A design stage that is handed the applicable ADRs and principles follows them. Test: the next item whose spec names ADRs has its plan written by a separate session from the handoff, and that plan cites them (the R-036 rehearsal plan cited every ID, but one agent wrote both the handoff and the plan).
  Status: untested
- A6: A rehearsal in this repository, with the skills loaded from `skills/` through `just setup-skills`, shows how a consumer's agent follows the guards. Test: R-016 Rehearse the lifecycle guards; it is broken if a consumer later reports a guard failure that the rehearsal passed.
  Status: holds (2026-11-27)
- A7: An agent reads a `pm-setup` reference file when the skill it runs cites it, and follows the rule there as it follows the managed section. Test: after R-047 Core rules file and a 15 KB managed section, re-run the V2 and V3b probes of `planning/research/2026-11-27-m3-rehearsal.md` in a fresh session; broken if either fails.
  Status: untested

## Not doing

<!--
- <thing>. Why: <reason>. Revisit: <condition | never>.
-->

- New views or modules in `skills/pm-docs-site/templates/`. Why: R-013 Docs-site package: publish and migrate replaces the copied templates; only fixes land there meanwhile. Revisit: never.
- Hosting the docs site (GitHub Pages or any deploy). Why: the site is a local view of the plan, and M1 is about reproducible builds. Revisit: after M5 Docs-site package 1.0.0 is done.
- Writing PM state from the site (drag and drop, edit actions). Why: PM state changes only through the pm-* skills; the site reads `planning.json` only. Revisit: never.
- Inferring `ENGINEERING.md` from a repository (`pm-engineering infer`). Why: R-035 was dropped on 2026-11-25; `pm-engineering add` is enough for now. Revisit: when a consumer asks for it, or after M5 Docs-site package 1.0.0 is done.
