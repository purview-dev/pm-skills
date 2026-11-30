// The built fixture site, read page by page: popup content stays out of search,
// every known ID and brief path is a link, every internal link resolves, and
// every link to an item, milestone or risk page is in that page's Linked from.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'bun:test';

import { loadPlanning } from '../src/lib/planning';
import { targets } from '../src/lib/references';
import { BUILD, FIXTURES, htmlPages, runCli, scratchFixture, siteConfig } from './helpers';
import { scanPage, type PageScan } from './scan';

// The fixture site's own options (test/fixtures/site/astro.config.ts), every view on.
export const FIXTURE_OPTIONS = `{ title: 'Fixture plan', planning: '../planning.json', docs: { root: '../docs', sources: [{ label: 'Guide', base: '.', include: ['README.md', 'guide/*.md'], prefix: 'docs/' }] } }`;
const ALL_VIEWS = { now: true, milestones: true, graph: true, features: true, inbox: true, briefs: true, strategy: true, decisions: true };
const planning = loadPlanning(join(FIXTURES, 'planning.json'));

interface Build {
	dist: string;
	pages: string[];
	scans: Record<string, PageScan>;
}

const scratches: string[] = [];

/** Build a scratch copy of the fixture with these options and scan every page for these known keys. */
async function build(prefix: string, options: string, known: Set<string>): Promise<Build> {
	const dir = scratchFixture(prefix);

	scratches.push(dir);
	writeFileSync(join(dir, 'site', 'astro.config.ts'), siteConfig(options));
	const result = runCli(['build', join(dir, 'site')]);

	if (result.code !== 0) throw new Error(result.stderr);
	const dist = join(dir, 'site', 'dist');
	const pages = htmlPages(dist);
	const scans: Record<string, PageScan> = {};

	for (const page of pages) scans[page] = await scanPage(readFileSync(join(dist, page), 'utf8'), known);

	return { dist, pages, scans };
}

/** Known keys that have a page in a build with these views (`none` is a page, not text). */
const keysWithPages = (views: typeof ALL_VIEWS) => new Set([...targets(planning, views).values()].filter((target) => target.href && target.key !== 'none').map((target) => target.key));

/** `plan/x/index.html` → `/plan/x/`; `index.html` → `/`. */
const urlOf = (page: string) => `/${page.replace(/index\.html$/, '')}`;
/** `/plan/x/` → `plan/x/index.html`. */
const fileOf = (path: string) => `${path.replace(/^\//, '')}${path.endsWith('/') || path === '' ? 'index.html' : ''}`.replace(/^$/, 'index.html');
const TARGET_PAGE = /^\/plan\/(features|milestones|risks|decisions|briefs|inbox)\/[^/]+\/$/;

let site: Build;
let dist = '';

beforeAll(async () => {
	site = await build('links-', FIXTURE_OPTIONS, keysWithPages(ALL_VIEWS));
	dist = site.dist;
}, BUILD);

afterAll(() => {
	for (const dir of scratches) rmSync(dir, { recursive: true, force: true });
});

const html = (page: string) => readFileSync(join(dist, page), 'utf8');

describe('popup templates', () => {
	it('are on the Board and Roadmap, and search ignores every one', () => {
		for (const page of ['plan/board/index.html', 'plan/roadmap/index.html']) {
			// Starlight has templates of its own (search, theme); only the item popups' count.
			const templates = html(page).match(/<template[^>]*data-item-detail[^>]*>/g) ?? [];

			expect({ page, count: templates.length > 0 }).toEqual({ page, count: true });
			for (const tag of templates) expect({ page, tag, ignored: tag.includes('data-pagefind-ignore') }).toEqual({ page, tag, ignored: true });
		}
	});

	it('mark each card link as a popup trigger with its template', () => {
		// Astro may inline the client script, whose selectors name these attributes too.
		const board = html('plan/board/index.html').replace(/<script[\s\S]*?<\/script>/g, '');
		const triggers = [...board.matchAll(/data-item="([^"]+)"/g)].map((match) => match[1]);
		const details = [...board.matchAll(/data-item-detail="([^"]+)"/g)].map((match) => match[1]);

		expect(triggers.length).toBeGreaterThan(0);
		expect(new Set(details)).toEqual(new Set(triggers));
	});
});


/** Every unlinked key and every link that does not resolve, page by page. */
function problems({ pages, scans }: Build) {
	const unlinked = pages.flatMap((page) => scans[page]!.unlinked.map((key) => `${page}: ${key}`));
	const dead = pages.flatMap((page) =>
		scans[page]!.links.flatMap((link) => {
			const [path = '', fragment] = link.href.split('#');
			const file = fileOf(path || urlOf(page));

			if (!pages.includes(file)) return [`${page}: ${link.href} (no page)`];
			if (fragment && !scans[file]!.ids.has(decodeURIComponent(fragment))) return [`${page}: ${link.href} (no #${fragment})`];

			return [];
		}),
	);

	return { unlinked, dead };
}

describe('the fixture build', () => {
	it('links every known ID and brief path on every page', () => {
		expect(problems(site).unlinked).toEqual([]);
	});

	it('resolves every internal link and anchor', () => {
		expect(problems(site).dead).toEqual([]);
	});

	it('gives every item, milestone and risk page a Linked from section', () => {
		const missing = site.pages.filter((page) => TARGET_PAGE.test(urlOf(page)) && !site.scans[page]!.hasLinkedFrom);

		expect(missing).toEqual([]);
	});

	it('lists every link to an item, milestone or risk page in the Linked from of that page', () => {
		const missing = site.pages.flatMap((page) =>
			site.scans[page]!.links
				.filter((link) => !link.derived)
				.map((link) => link.href.split('#')[0]!)
				.filter((path) => TARGET_PAGE.test(path) && path !== urlOf(page))
				.filter((path) => !site.scans[fileOf(path)]?.linkedFrom.has(urlOf(page)))
				.map((path) => `${urlOf(page)} -> ${path}`),
		);

		expect([...new Set(missing)]).toEqual([]);
	});

	it('lists in Linked from only pages that do link to that page', () => {
		const extra = site.pages
			.filter((page) => TARGET_PAGE.test(urlOf(page)))
			.flatMap((page) =>
				[...site.scans[page]!.linkedFrom]
					.filter((source) => {
						const scan = site.scans[fileOf(source)];

						return !scan?.links.some((link) => !link.derived && link.href.split('#')[0] === urlOf(page));
					})
					.map((source) => `${urlOf(page)} lists ${source}`),
			);

		expect(extra).toEqual([]);
	});
});

describe('a build with views off', () => {
	const views = { ...ALL_VIEWS, milestones: false, features: false, inbox: false, briefs: false, strategy: false, decisions: false };
	let off: Build;

	beforeAll(async () => {
		off = await build('links-off-', `{ title: 'Views', planning: '../planning.json', views: ['now'] }`, keysWithPages(views));
	}, BUILD);

	it('links only to pages that were built, and links what still has a page', () => {
		expect(problems(off)).toEqual({ unlinked: [], dead: [] });
	});

	it('the log shows an item with no page as its ID and its title as logged, unlinked', () => {
		const log = readFileSync(join(off.dist, 'plan', 'log', 'index.html'), 'utf8');

		expect(log).toMatch(/R-011(?:\s|<[^>]+>)*Write the first export/);
		expect(log).not.toContain('href="/plan/features/r-011/"');
	});
});
describe('brief and inbox pages', () => {
	it('a brief page renders its section table and links IDs inside it', () => {
		const page = html('plan/briefs/2026-11-09-invoice-export/index.html');

		expect(page).toContain('<table');
		expect(page).toContain('href="/plan/features/r-012/"');
		expect(page).toContain('None recorded.');
	});

	it('a brief with no sections still has its facts and Linked from', () => {
		const page = html('plan/briefs/2026-11-07-referrals/index.html');

		expect(page).toContain('data-linked-from');
		expect(page).toContain('shaping');
	});

	it('an inbox page renders Reproduction as a list', () => {
		const page = html('plan/inbox/2026-11-08-1010-csv-encoding/index.html');

		expect(page).toMatch(/<h2[^>]*>Reproduction<\/h2>/);
		expect(page).toContain('<ol>');
	});

	it('an inbox page description starts with a capital letter', () => {
		for (const entry of planning.inbox) {
			const page = html(`plan/inbox/${entry.file.split('/').at(-1)!.replace(/\.md$/, '').toLowerCase()}/index.html`);
			const description = page.match(/<meta name="description" content="([^"]*)"/)?.[1];

			expect({ file: entry.file, description }).toEqual({ file: entry.file, description: expect.stringMatching(/^[A-Z][a-z-]* in the inbox, captured /) });
		}
	});

	it('the briefs list names a brief with an ID once: <ID> <title>', () => {
		const text = html('plan/briefs/index.html').replace(/<[^>]+>/g, '');

		// The brief's full label is `<ID> <title>`, so no separate ID goes before it.
		expect({ named: text.match(/R-012 Invoice export/g)?.length, doubled: text.includes('R-012 R-012') }).toEqual({ named: 1, doubled: false });
	});

	it("each inbox card's Open link is named for its entry", () => {
		const page = html('plan/inbox/index.html');

		for (const entry of planning.inbox) {
			const title = entry.title.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

			expect(page).toContain(`aria-label="Open ${title}"`);
		}
	});

	it('the list pages link each brief and inbox file to its page', () => {
		expect(html('plan/briefs/index.html')).toContain('href="/plan/briefs/2026-11-09-invoice-export/"');
		expect(html('plan/inbox/index.html')).toContain('href="/plan/inbox/2026-11-08-1010-csv-encoding/"');
	});
});

describe('ADR pages', () => {
	it('render a section table as HTML and link IDs, inside code too', () => {
		const page = html('plan/decisions/adr-002/index.html');

		expect(page).toContain('<table>');
		expect(page).toContain('href="/plan/features/r-012/"');
		expect(html('plan/decisions/adr-003/index.html')).toMatch(/<code><a href="\/plan\/features\/r-013\/"[^>]*>R-013<\/a><\/code>/);
	});

	it('leave out a missing section and say so for an empty one', () => {
		const page = html('plan/decisions/adr-004/index.html');

		expect(page).not.toMatch(/<h2[^>]*>Consequences<\/h2>/);
		expect(page).toMatch(/<h2[^>]*>Context<\/h2>\s*<p>None recorded\.<\/p>/);
	});

	it('ADR-003 keeps the image alt and links emphasis, never the link text or alt', () => {
		const page = html('plan/decisions/adr-003/index.html');

		expect(page).toMatch(/alt="a (>|&gt;) R-012"/);
		expect(page).toMatch(/<em><a href="\/plan\/features\/r-012\/"[^>]*>R-012<\/a><\/em>/);
		expect(page).toMatch(/<a href="https:\/\/x\/?"[^>]*>R-012<\/a>/);
	});
});

describe('the Decisions page', () => {
	it('shows every row without JavaScript', () => {
		const page = html('plan/decisions/index.html');

		expect(page).toContain('<noscript><style>.decisions [hidden]');
		for (const adr of planning.adrs) expect(page).toContain(`data-adr="${adr.id}"`);
	});
});
