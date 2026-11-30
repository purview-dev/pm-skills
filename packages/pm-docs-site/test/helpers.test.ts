import { existsSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'bun:test';

import { BUILD, CHECK, childTimeout, CLI, PACKAGE, runCli, scratchFixture, siteConfig, stripComments } from './helpers';

const scratches: string[] = [];

/** A scratch fixture site of its own, so these builds never share test/fixtures/site with cli.test.ts. */
function scratchSite(prefix: string): string {
	const dir = scratchFixture(prefix);

	scratches.push(dir);
	writeFileSync(join(dir, 'site', 'astro.config.ts'), siteConfig("{ title: 'Kill', planning: '../planning.json' }"));

	return dir;
}

afterAll(() => {
	for (const dir of scratches) rmSync(dir, { recursive: true, force: true });
});

describe('runCli', () => {
	it('childTimeout gives a build 10s under BUILD and anything else 10s under CHECK', () => {
		expect(childTimeout(['build', 'site'])).toBe(170_000);
		expect(childTimeout(['check', 'site'])).toBe(50_000);
		expect(childTimeout([])).toBe(50_000);
	});

	it(
		'kills a child that passes its timeout and says so on stderr',
		() => {
			const site = join(scratchSite('kill-early-'), 'site');
			const result = runCli(['build', site], PACKAGE, { timeout: 50 });

			expect(result.timedOut).toBe(true);
			expect(result.code).not.toBe(0);
			expect(result.stderr.startsWith(`runCli: timed out after 50ms: node lib/cli.ts build ${site}\n`)).toBe(true);
		},
		CHECK,
	);

	it(
		'a build killed after Astro has started leaves a scratch folder that can be removed',
		async () => {
			const dir = scratchSite('kill-started-');
			const proc = Bun.spawn(['node', CLI, 'build', join(dir, 'site')], { cwd: PACKAGE, stdout: 'ignore', stderr: 'ignore' });
			const deadline = Date.now() + BUILD - 20_000;

			try {
				// Astro writes the site's .astro folder once it has loaded and starts the build.
				while (!existsSync(join(dir, 'site', '.astro')) && proc.exitCode === null && Date.now() < deadline) await Bun.sleep(50);
				expect(existsSync(join(dir, 'site', '.astro'))).toBe(true);
			} finally {
				proc.kill('SIGKILL');
				await proc.exited;
			}

			rmSync(dir, { recursive: true, force: true });
			expect(existsSync(dir)).toBe(false);
		},
		BUILD,
	);

	it(
		'a child that finishes in time is not marked and keeps its stderr',
		() => {
			const result = runCli(['nope'], PACKAGE);

			expect(result.timedOut).toBe(false);
			expect(result.code).toBe(2);
			expect(result.stderr).toContain('usage: pm-docs-site <dev | build | check>');
			expect(result.stderr).not.toContain('runCli: timed out');
		},
		CHECK,
	);
});

describe('stripComments', () => {
	it('strips a line comment after an apostrophe in JSX text', () => {
		expect(stripComments("<p>Don't</p>\n// gone\nconst a = 1;")).toBe("<p>Don't</p>\n\nconst a = 1;");
	});

	it('keeps // inside a string', () => {
		expect(stripComments("const u = 'http://x'; // c")).toBe("const u = 'http://x'; \n");
	});

	it('keeps a template literal across lines', () => {
		expect(stripComments('const t = `a\n// not a comment`;')).toBe('const t = `a\n// not a comment`;');
	});
});