default:
    @just --list

# Verify the required tools exist, then install the git hooks.
install: check-prerequisites
    bun install --frozen-lockfile
    lefthook install
    bun skills/pm-session/references/pm-next/scripts/sync.ts driver

check-prerequisites:
    @command -v bun >/dev/null || { echo "bun is required: https://bun.sh"; exit 1; }
    @command -v bunx >/dev/null || { echo "bunx is required (ships with bun)"; exit 1; }
    @command -v lefthook >/dev/null || { echo "lefthook is required: https://lefthook.dev/installation"; exit 1; }

# Re-link this repo's skills into .claude/ and .agents/, preserving other skills (--cli: use copied skills).
setup-skills *args:
    bun scripts/setup-skills.ts {{args}}

# Check skill structure and cross-references.
validate:
    bun scripts/validate.ts

# Test the skills' scripts (pm-export's exporter, pm-lint, pm-checkpoint and pm-next contracts, pm-ship's host adapters and poll loop, pm-docs-site's consumer script, and the behavioural-evaluation harness). Fast; pm-next's and pm-ship's slow git tests are separate.
test:
    bun test scripts/ evaluations/ skills/pm-setup/scripts/ skills/pm-specify/scripts/ skills/pm-verify/scripts/ skills/pm-docs/references/pm-export/ skills/pm-help/ skills/pm-docs/references/pm-lint/ skills/pm-docs/references/pm-docs-site/ skills/pm-session/references/pm-checkpoint/ skills/pm-session/references/pm-next/ skills/pm-ship/ --path-ignore-patterns='**/pm-next/scripts/sync.test.ts' --path-ignore-patterns='**/pm-ship/scripts/land.test.ts' --path-ignore-patterns='**/pm-setup/scripts/install.test.ts' --path-ignore-patterns='**/pm-setup/scripts/assess.test.ts' --path-ignore-patterns='**/pm-verify/scripts/receipt.test.ts' --parallel=4

# Test physical bundle integrity and scoped recovery. Slow on Windows.
test-install:
    bun test skills/pm-setup/scripts/install.test.ts --timeout 15000

# Test migration assessment against real Git repositories. Slow on Windows.
test-assess:
    bun test skills/pm-setup/scripts/assess.test.ts --timeout 15000

# Test revision-bound receipts against real Git repositories. Slow on Windows.
test-receipt:
    bun test skills/pm-verify/scripts/receipt.test.ts --timeout 15000

# Test pm-next's PM branch sync against real git remotes. Slow (minutes); run on demand and in CI, not on every push.
test-pm-sync:
    bun test skills/pm-session/references/pm-next/

# Test pm-ship land against real git: push, PR title and body, cleanup, a linked worktree, and the guards. Slow; run on demand and in CI, not on every push.
test-pm-ship-land:
    bun test skills/pm-ship/scripts/land.test.ts --timeout 60000

# Refresh the release integrity manifest after changing shipped skill files.
install-manifest:
    bun scripts/install-manifest.ts

# Verify real skills CLI installation into a disposable consumer.
install-check:
    bun scripts/install-smoke.ts

# Inspect the optional delivery knowledge index without modifying the project.
delivery-check:
    bun skills/pm-setup/scripts/delivery.ts check --root .

delivery-report:
    bun skills/pm-setup/scripts/delivery.ts report --root .

# Bring main up to date after a pull request merges, whatever the merge method (pm-next's PM sync).
pm-sync:
    bun skills/pm-session/references/pm-next/scripts/sync.ts pull

# Check planning/ against the PM file format rules (pm-lint). `just pm-lint fix` repairs the layout ones.
pm-lint command="check":
    bun skills/pm-docs/references/pm-lint/scripts/lint.ts {{command}}

# Require committed two-host release evidence for the current skills and evaluation inputs.
release-gate:
    bun evaluations/release-gate.ts check

# Fast checks for every push: skill validation, the fast script tests, PM file format, and Markdown. Used by the lefthook pre-push hook.
verify: validate test pm-lint
    bunx markdownlint-cli2 "**/*.md" "#node_modules"

# Report the estimated tokens each session loads, against the performance budgets in the managed section.
perf:
    bun skills/pm-help/scripts/context.ts --root .

# Full local check, everything CI runs: verify, then the slow PM sync and pm-ship land tests and the docs-site package suite. On demand only.
lint-check: verify test-install test-assess test-receipt install-check test-pm-sync test-pm-ship-land package-test

# Lint all Markdown and apply automatic fixes.
lint-fix:
    bunx markdownlint-cli2 --fix "**/*.md" "#node_modules"

# Bump package.json: patch, minor, major, or set <version> (stable releases only). Raising the major also bumps the rules version.
bump part *args:
    bun scripts/bump-version.ts {{part}} {{args}}

# Check the version against main (default: the merge base with origin/main). Used by the lefthook pre-push hook.
version-check base="":
    bun scripts/check-version.ts {{base}}

# Build the pm-docs-site package that docs-site/ and examples/demo/ link by `file:`. Needs Node 24 or later.
[group('Docs')]
docs-build:
    cd packages/pm-docs-site && bun install --frozen-lockfile
    cd packages/pm-docs-site && node scripts/build.ts

# Serve the project site (plan, README, every skill) at http://localhost:4321. Needs Node 24 or later.
[group('Docs')]
docs: docs-build
    cd docs-site && bun install --frozen-lockfile --force
    cd docs-site && bun run dev

# Build the project site with its search index, then serve the build at http://localhost:4321. Needs Node 24 or later.
[group('Docs')]
docs-preview: docs-build
    cd docs-site && bun install --frozen-lockfile --force
    cd docs-site && bun run build
    cd docs-site && bun run preview

# Build the pm-docs-site package, then type-check and build the project site. The install is forced: bun hardlinks the `file:` dependency, so a rebuilt package file would otherwise never reach the site.
[group('Docs')]
docs-check: docs-build
    cd docs-site && bun install --frozen-lockfile --force
    cd docs-site && bun run check
    cd docs-site && bun run build

# Test and type-check the pm-docs-site package (published from publish-pm-docs-site.yml), then run its browser tests in Chromium. Its builds need Node 24 or later.
[group('Docs')]
[working-directory('packages/pm-docs-site')]
package-test: && demo-check
    bun install --frozen-lockfile
    bun test
    bun run check
    bunx playwright install chromium
    bun run test:browser
    bun run test:browser:dev

# Build the package and the demo site (examples/demo, an invented plan that fills every view), then serve the build at http://localhost:4321. Needs Node 24 or later.
[group('Docs')]
demo: docs-build
    cd examples/demo && bun install --frozen-lockfile --force
    cd examples/demo && bun run build
    cd examples/demo && bun run preview

# Check the demo site: its export is current and valid, its PM files lint clean, every page builds with content, and two builds give byte-identical HTML (part of package-test).
[group('Docs')]
demo-check: docs-build
    bun skills/pm-docs/references/pm-export/scripts/export.ts check --root examples/demo --pm-root planning/
    bun skills/pm-docs/references/pm-export/scripts/export.ts validate examples/demo/planning/planning.json
    bun skills/pm-docs/references/pm-lint/scripts/lint.ts check --root examples/demo --pm-root planning/
    cd examples/demo && bun install --frozen-lockfile --force
    cd examples/demo && bun run build
    bun scripts/check-demo.ts
    cd packages/pm-docs-site && node scripts/check-reproducible.ts ../../examples/demo