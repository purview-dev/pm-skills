// planning.json's briefs and inbox files as the `brief-sections` and
// `inbox-sections` content collections: one entry per section, its heading
// rendered as inline HTML and a non-blank body rendered once, as `adr-sections`
// is (ADR-015), with relative images resolved against the file in briefs/ or
// inbox/ beside planning.json (ADR-017). A brief or inbox page renders these
// entries, and siteRefs() reads the same HTML for Linked from.

import type { Loader, LoaderContext } from 'astro/loaders';
import config from 'virtual:pm-docs-site/config';

import { loadPlanning } from '../lib/planning';
import { recordEntries, recordFile, renderSection, type RecordFolder } from './sections';

/** One `brief-sections` or `inbox-sections` entry's data. */
export type RecordSectionData = { record: string; index: number; heading: string; headingHtml: string; blank: boolean };

const escapeHtml = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/**
 * A heading's inline Markdown as HTML, with the site's own processor: the inside
 * of the one paragraph it renders to. Anything else (`1. First` renders as a
 * list) is not inline, so the heading stays its text, escaped.
 */
export async function headingHtml(context: Pick<LoaderContext, 'renderMarkdown'>, heading: string): Promise<string> {
	const { html } = await context.renderMarkdown(heading);
	const paragraph = html.trim().match(/^<p>([\s\S]*)<\/p>$/);

	return paragraph && !paragraph[1]!.includes('<p>') ? paragraph[1]! : escapeHtml(heading);
}

/**
 * What a page renders for one section: its stored heading HTML and whether it
 * is blank. With no stored entry (under `dev`, a re-export the loader has not
 * reloaded), the heading's escaped text and no body, so the page never fails.
 */
export function sectionParts(data: RecordSectionData | undefined, heading: string): { headingHtml: string; blank: boolean } {
	return data ? { headingHtml: data.headingHtml, blank: data.blank } : { headingHtml: escapeHtml(heading), blank: true };
}

function sectionsLoader(name: string, folder: RecordFolder, on: () => boolean, records: () => { key: string; sections: { heading: string; markdown: string }[] }[]): Loader {
	return {
		name,
		async load(context) {
			const { store, parseData } = context;

			store.clear();
			// No view, no pages: import no image, so a missing one cannot fail the build.
			if (!on()) return;

			for (const entry of recordEntries(records())) {
				const data: RecordSectionData = { record: entry.record, index: entry.index, heading: entry.heading, headingHtml: await headingHtml(context, entry.heading), blank: entry.blank };

				store.set({
					id: entry.id,
					data: await parseData({ id: entry.id, data }),
					// A blank section has a heading and no body to render.
					...(entry.blank ? {} : await renderSection(context, entry.markdown, recordFile(config.planning, folder, entry.record), entry.id)),
				});
			}
		},
	};
}

export const briefSectionsLoader = (): Loader =>
	sectionsLoader('brief-sections', 'briefs', () => config.views.briefs, () => loadPlanning().briefs.map((brief) => ({ key: brief.path, sections: brief.sections })));

export const inboxSectionsLoader = (): Loader =>
	sectionsLoader('inbox-sections', 'inbox', () => config.views.inbox, () => loadPlanning().inbox.map((entry) => ({ key: entry.file, sections: entry.sections })));
