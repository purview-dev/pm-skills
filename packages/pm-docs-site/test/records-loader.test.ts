// Brief and inbox sections are rendered once per build, as ADR sections are
// (ADR-015, ADR-017): one entry per non-blank section, its relative images
// resolved against the file beside planning.json.
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { describe, expect, it, mock } from 'bun:test';

import { hasContent } from '../src/loaders/adrs';
import { briefSectionsLoader, inboxSectionsLoader } from '../src/loaders/records';
import { recordEntries, recordFile, recordSectionId } from '../src/loaders/sections';
import { FIXTURES } from './helpers';

const context = () => ({
	config: { root: pathToFileURL(join(FIXTURES, 'site', '/')) },
	store: { set: mock(), clear: mock(), delete: mock() },
	parseData: async ({ data }: { data: unknown }) => data,
	renderMarkdown: mock(async (_markdown: string) => ({ html: '' })),
	generateDigest: () => 'digest',
	logger: { info: mock() },
});

describe('record sections', () => {
	it('recordFile resolves a brief and an inbox file beside planning.json', () => {
		expect(recordFile('/r/planning/planning.json', 'briefs', 'planning/briefs/2026-11-09-invoice-export.md')).toBe(join('/r/planning', 'briefs', '2026-11-09-invoice-export.md'));
		expect(recordFile('/r/planning/planning.json', 'inbox', 'planning/inbox/a.md')).toBe(join('/r/planning', 'inbox', 'a.md'));
	});

	it('recordSectionId is slug/index', () => {
		expect(recordSectionId('2026-11-09-invoice-export', 3)).toBe('2026-11-09-invoice-export/3');
	});

	it('recordEntries keeps every section, flags the blank ones, and keeps each index', () => {
		const entries = recordEntries([{ key: 'p/a.md', sections: [{ heading: 'A', markdown: ' ' }, { heading: 'B', markdown: 'b' }] }]);

		expect(entries).toEqual([
			{ id: 'a/0', record: 'p/a.md', index: 0, heading: 'A', markdown: ' ', blank: true },
			{ id: 'a/1', record: 'p/a.md', index: 1, heading: 'B', markdown: 'b', blank: false },
		]);
	});

	it('a whitespace-only section has no content, the one predicate the loaders and site-refs share', () => {
		expect(hasContent('  \n')).toBe(false);
		expect(recordEntries([{ key: 'p/a.md', sections: [{ heading: 'A', markdown: '  \n\t' }] }]).map((entry) => entry.blank)).toEqual([true]);
	});

	it('recordEntries throws on two records with one slug', () => {
		expect(() => recordEntries([{ key: 'p/a.md', sections: [{ heading: 'A', markdown: 'x' }] }, { key: 'q/A.md', sections: [{ heading: 'A', markdown: 'y' }] }])).toThrow('Duplicate');
	});

	it('the brief and inbox loaders store every section once, each non-blank body against its file', async () => {
		const briefs = context();
		const inbox = context();

		await briefSectionsLoader().load(briefs as never);
		await inboxSectionsLoader().load(inbox as never);

		const ids = (ctx: ReturnType<typeof context>) => ctx.store.set.mock.calls.map(([entry]) => (entry as { id: string }).id);
		const paths = (ctx: ReturnType<typeof context>) => ctx.store.set.mock.calls.map(([entry]) => (entry as { filePath: string }).filePath);

		// Every section is stored, so its heading renders; the empty Open questions (index 2) has no body.
		expect(ids(briefs)).toEqual(['2026-11-09-invoice-export/0', '2026-11-09-invoice-export/1', '2026-11-09-invoice-export/2', '2026-11-09-invoice-export/3']);
		expect(paths(briefs)[2]).toBeUndefined();
		expect(paths(briefs).filter(Boolean).every((path) => path.endsWith('briefs/2026-11-09-invoice-export.md'))).toBe(true);
		expect(ids(inbox)).toEqual(['2026-11-08-1010-csv-encoding/0', '2026-11-08-1010-csv-encoding/1', '2026-11-09-0900-yearly-export/0']);
		expect(paths(inbox)[0]).toEndWith('inbox/2026-11-08-1010-csv-encoding.md');
		// Four headings and three non-blank bodies.
		expect(briefs.renderMarkdown).toHaveBeenCalledTimes(7);
	});

	it('stores each heading as inline HTML and a blank section without a body (finding 13)', async () => {
		const ctx = context();

		ctx.renderMarkdown = mock(async (markdown: string) => ({ html: `<p>${markdown.replace(/`([^`]+)`/g, '<code>$1</code>')}</p>\n` }));
		await briefSectionsLoader().load(ctx as never);

		const stored = ctx.store.set.mock.calls.map(([entry]) => entry as { id: string; data: { headingHtml: string; blank: boolean }; rendered?: unknown });
		const open = stored.find((entry) => entry.id === '2026-11-09-invoice-export/2')!;

		expect(stored.map((entry) => entry.data.headingHtml)).toEqual(['Problem', 'Proposal', 'Open questions', 'Decision']);
		expect(open.data.blank).toBe(true);
		expect(open.rendered).toBeUndefined();
	});

	it('keeps a heading that does not render to one paragraph as escaped text', async () => {
		const ctx = context();

		ctx.renderMarkdown = mock(async (markdown: string) => ({ html: markdown.startsWith('1.') ? '<ol><li>x</li></ol>' : `<p>${markdown}</p>` }));
		const { headingHtml } = await import('../src/loaders/records');

		expect(await headingHtml(ctx as never, 'Use `R-012` & <b>')).toBe('Use `R-012` & <b>');
		expect(await headingHtml(ctx as never, '1. First & <b>')).toBe('1. First &amp; &lt;b&gt;');
	});
	it('a section with no stored entry (stale under dev) shows its escaped heading and no body, never a crash', async () => {
		const { sectionParts } = await import('../src/loaders/records');

		expect(sectionParts(undefined, 'Notes & <draft>')).toEqual({ headingHtml: 'Notes &amp; &lt;draft&gt;', blank: true });
		expect(sectionParts({ record: 'p/a.md', index: 0, heading: 'A', headingHtml: '<em>A</em>', blank: false }, 'A')).toEqual({ headingHtml: '<em>A</em>', blank: false });
	});
});