default:
    @just --list

# Verify the required tools exist, then install the git hooks.
install: check-prerequisites
    lefthook install
    bun skills/pm-next/scripts/sync.ts driver

check-prerequisites:
    @command -v bun >/dev/null || { echo "bun is required: https://bun.sh"; exit 1; }
    @command -v bunx >/dev/null || { echo "bunx is required (ships with bun)"; exit 1; }
    @command -v lefthook >/dev/null || { echo "lefthook is required: https://lefthook.dev/installation"; exit 1; }

# Clear and re-link this repo's pm-* skills into .claude/ and .agents/ (--cli: use the skills CLI, which copies).
setup-skills *args:
    bun scripts/setup-skills.ts {{args}}

# Check skill structure and cross-references.
validate:
    bun scripts/validate.ts

# Test the skills' scripts (pm-export's exporter, pm-lint, pm-checkpoint and pm-next contracts, and pm-docs-site's consumer script). Fast; pm-next's slow git test is separate.
test:
    bun test scripts/ skills/pm-export/ skills/pm-help/ skills/pm-lint/ skills/pm-docs-site/ skills/pm-checkpoint/ skills/pm-next/ --path-ignore-patterns='**/pm-next/scripts/sync.test.ts' --parallel=4

# Test pm-next's PM branch sync against real git remotes. Slow (minutes); run on demand and in CI, not on every push.
test-pm-sync:
    bun test skills/pm-next/

# Bring main up to date after a pull request merges, whatever the merge method (pm-next's PM sync).
pm-sync:
    bun skills/pm-next/scripts/sync.ts pull

# Check planning/ against the PM file format rules (pm-lint). `just pm-lint fix` repairs the layout ones.
pm-lint command="check":
    bun skills/pm-lint/scripts/lint.ts {{command}}

# Fast checks for every push: skill validation, the fast script tests, PM file format, and Markdown. Used by the lefthook pre-push hook.
verify: validate test pm-lint
    bunx markdownlint-cli2 "**/*.md" "#node_modules"

# Report the estimated tokens each session loads, against the performance budgets in the managed section.
perf:
    bun skills/pm-help/scripts/context.ts --root .

# Full local check, everything CI runs: verify, then the slow PM sync test and the docs-site package suite. On demand only.
lint-check: verify test-pm-sync package-test

# Lint all Markdown and apply automatic fixes.
lint-fix:
    bunx markdownlint-cli2 --fix "**/*.md" "#node_modules"

# Bump package.json: patch, minor, major, prepatch, preminor, premajor, prerelease [--preid <id>], release, or set <version>. Raising the major also bumps the rules version.
bump part *args:
    bun scripts/bump-version.ts {{part}} {{args}}

# Check the version against main (default: the merge base with origin/main). Used by the lefthook pre-push hook.
version-check base="":
    bun scripts/check-version.ts {{base}}

# Serve the project site (plan, README, every skill) at http://localhost:4321. Builds the pm-docs-site package first. Needs Node 24 or later.
[group('Docs')]
docs:
    cd packages/pm-docs-site && bun install --frozen-lockfile
    cd packages/pm-docs-site && node scripts/build.ts
    cd docs-site && bun install --frozen-lockfile
    cd docs-site && bun run dev

# Build the project site with its search index, then serve the build at http://localhost:4321. Builds the pm-docs-site package first. Needs Node 24 or later.
[group('Docs')]
docs-preview:
    cd packages/pm-docs-site && bun install --frozen-lockfile
    cd packages/pm-docs-site && node scripts/build.ts
    cd docs-site && bun install --frozen-lockfile
    cd docs-site && bun run build
    cd docs-site && bun run preview

# Build the pm-docs-site package, then type-check and build the project site.
[group('Docs')]
docs-check:
    cd packages/pm-docs-site && bun install --frozen-lockfile
    cd packages/pm-docs-site && node scripts/build.ts
    cd docs-site && bun install --frozen-lockfile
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
demo:
    cd packages/pm-docs-site && bun install --frozen-lockfile
    cd packages/pm-docs-site && node scripts/build.ts
    cd examples/demo && bun install --frozen-lockfile
    cd examples/demo && bun run build
    cd examples/demo && bun run preview

# Check the demo site: its export is current and valid, its PM files lint clean, every page builds with content, and two builds give byte-identical HTML (part of package-test).
[group('Docs')]
demo-check:
    bun skills/pm-export/scripts/export.ts check --root examples/demo --pm-root planning/
    bun skills/pm-export/scripts/export.ts validate examples/demo/planning/planning.json
    bun skills/pm-lint/scripts/lint.ts check --root examples/demo --pm-root planning/
    cd packages/pm-docs-site && bun install --frozen-lockfile
    cd packages/pm-docs-site && node scripts/build.ts
    cd examples/demo && bun install --frozen-lockfile
    cd examples/demo && bun run build
    bun scripts/check-demo.ts
    cd packages/pm-docs-site && node scripts/check-reproducible.ts ../../examples/demo