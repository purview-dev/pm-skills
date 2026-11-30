import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, it } from 'bun:test';

import { PACKAGE, stripComments } from './helpers';

const BROWSER = join(PACKAGE, 'test', 'browser');

/** The body of a spec's hydrated() helper, a function declaration or an arrow function; undefined when it has none. */
function hydratedBody(source: string): string | undefined {
	return source.match(/(?:async function hydrated\([^)]*\)[^{]*|const hydrated = async \([^)]*\)[^=]*=>\s*)\{([\s\S]*?)\n\}/)?.[1];
}

/** Whether a hydrated() body passes HYDRATED as a timeout in code, not only in a comment. */
function waitsHydrated(body: string): boolean {
	return stripComments(body).includes('{ timeout: HYDRATED }');
}

it('every hydrated() helper in a browser spec waits HYDRATED, not the default', () => {
	const specs = readdirSync(BROWSER).filter((file) => file.endsWith('.browser.ts'));
	const helpers = specs.flatMap((file) => {
		const body = hydratedBody(readFileSync(join(BROWSER, file), 'utf8'));
		return body === undefined ? [] : [{ file, body }];
	});

	expect(helpers.map((helper) => helper.file)).toEqual(expect.arrayContaining(['board.browser.ts', 'graph.browser.ts', 'timeline.browser.ts']));
	for (const helper of helpers) expect({ file: helper.file, waits: waitsHydrated(helper.body) }).toEqual({ file: helper.file, waits: true });
});

it('finds an arrow-function hydrated helper as well as a function declaration', () => {
	expect(hydratedBody('const hydrated = async (page: Page) => {\n\tawait x.toBeVisible({ timeout: HYDRATED });\n};\n')).toContain('timeout: HYDRATED');
	expect(hydratedBody('async function hydrated(page: Page): Promise<void> {\n\tawait x.toBeVisible({ timeout: HYDRATED });\n}\n')).toContain('timeout: HYDRATED');
});

it('does not count a HYDRATED timeout written only in a comment', () => {
	expect(waitsHydrated('\tawait x.toBeVisible();\n\t// pass { timeout: HYDRATED } here\n')).toBe(false);
	expect(waitsHydrated('\tawait x.toBeVisible({ timeout: HYDRATED });\n')).toBe(true);
});

// A wait for an island's hydration marker, or for Astro to drop `ssr`, anywhere in a spec.
const HYDRATION_WAIT = /\.plan-board__filters'\)\)\.toBeVisible\(|\.plan-graph__toolbar'\)\)\.toBeVisible\(|\.plan-timeline__toolbar'\)\)\.toBeVisible\(|not\.toHaveAttribute\('ssr'/;

it('every hydration wait in a browser spec passes a timeout, not the 5000ms default', () => {
	const defaults = readdirSync(BROWSER)
		.filter((file) => file.endsWith('.browser.ts'))
		.flatMap((file) =>
			readFileSync(join(BROWSER, file), 'utf8')
				.split('\n')
				.map((line, index) => ({ at: `${file}:${index + 1}`, line }))
				.filter(({ line }) => HYDRATION_WAIT.test(line) && !line.includes('timeout:')),
		)
		.map(({ at }) => at);

	expect(defaults).toEqual([]);
});
