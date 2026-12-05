#!/usr/bin/env node
// pm-docs-site <dev | build | check> [site-dir] [--title <t>] [--planning <p>] [--port <n>] [--host <h>]
// pm-docs-site version [site-dir]
// pm-docs-site peers architecture
// pm-docs-site --help
//
// dev and build run Astro on the site folder: with its astro.config file when it
// has one, else with the integration built from --title and --planning. check
// builds nothing: it reads the export and the docs sources and reports problems.
// --port and --host (or the PORT and HOST environment variables, an Aspire
// AddViteApp resource sets PORT) pass through to Astro's dev and build server
// config, so an Aspire AppHost resource can serve the site on its own port.
// version answers the questions a consumer and the skill ask of an installed
// package -- its version, the export schemaVersions it reads, and, for a site
// folder, the version that folder installs -- so neither has to read the
// package's own source. peers architecture prints the astroc4 install command,
// so the skill never has to state its exact version. --help (-h) prints the
// commands and options and exits 0: asking for help is not an error.
//
// Each option is `--name value` or `--name=value`. An unknown option and an
// option with an empty or missing value (`--title ''`, `--title=`) are usage
// errors: the CLI names the argument, prints the usage, and exits 2.
//
// Argument parsing (`parse`) lives in cli-args.ts, a side-effect-free module,
// so a test can import it without running main() below, which this file calls
// unconditionally as the process entry point.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import type { AstroInlineConfig } from 'astro';

import { INSTALL_COMMAND } from './astroc4.ts';
import { parse } from './cli-args.ts';
import { disableUpdateCheck } from './dev-env.ts';
import { resolveOptions } from './options.ts';
import { SUPPORTED_SCHEMA_VERSIONS, parseExport } from './schema-version.ts';
import { loadSiteOptions } from './site-options.ts';
import type { ResolvedOptions } from './types.ts';

const USAGE = [
	'usage: pm-docs-site <dev | build | check> [site-dir] [--title <title>] [--planning <path>] [--port <n>] [--host <host>]',
	'       pm-docs-site version [site-dir]',
	'       pm-docs-site peers architecture',
	'       pm-docs-site --help',
].join('\n');

/** `--help`: the commands, the options, and where the documentation lives. */
const HELP = `${USAGE}

Commands
  dev [site-dir]        Serve the site with Astro's dev server
  build [site-dir]      Build the static site and its search index into dist/
  check [site-dir]      Build nothing: check the export and the docs source folders
  version [site-dir]    Print this package's version and the export schemaVersions it
                        reads, then the version a site folder installs
  peers architecture    Print the architecture option's install command

Options
  --title <title>       Site title, for a site folder without an astro.config.*
  --planning <path>     The export, for a site folder without an astro.config.*
  --port <n>            The server port for dev and build; dev falls back to PORT
  --host <host>         The server host for dev and build; dev falls back to HOST
  -h, --help            Print this help and exit

Documentation: https://purview.dev/docs/pm-skills/`;

/** The package's version, read beside this module: lib/ and dist/ both sit one level under it. */
function packageVersion(): string {
	return (JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }).version;
}

/** A site's manifest: parsed, missing, or not JSON, so a broken site is named rather than guessed at. */
type SiteManifest = { ok: true; pkg: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } } | { ok: false; reason: 'missing' | 'invalid' };

function siteManifest(siteDir: string): SiteManifest {
	const path = join(siteDir, 'package.json');

	if (!existsSync(path)) return { ok: false, reason: 'missing' };

	try {
		return { ok: true, pkg: JSON.parse(readFileSync(path, 'utf8')) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> } };
	} catch {
		return { ok: false, reason: 'invalid' };
	}
}

/** The `@purview-dev/pm-docs-site` spec a site's manifest installs, if it installs one. */
function dependency(manifest: { dependencies?: Record<string, string>; devDependencies?: Record<string, string> }): string | undefined {
	return manifest.dependencies?.['@purview-dev/pm-docs-site'] ?? manifest.devDependencies?.['@purview-dev/pm-docs-site'];
}

/**
 * Whether a spec follows new releases: the `latest` tag, or a local
 * `file:`/`link:` folder (a repository developing the package). A version or a
 * range (`^0.1.0-pre.11`) never moves past what it names.
 */
function followsLatest(spec: string): boolean {
	return spec === 'latest' || spec.startsWith('file:') || spec.startsWith('link:');
}

/** A `file:`/`link:` spec's version: the folder's own package.json, which bun links, not a registry range. */
function linkedVersion(siteDir: string, spec: string): string | undefined {
	try {
		const folder = resolve(siteDir, spec.slice('file:'.length));
		const manifest = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as { version?: string };

		return manifest.version;
	} catch {
		return undefined;
	}
}

/**
 * `version [site-dir]`: this package, what it reads, and what a site installs.
 * The skill and a consumer read these lines instead of reaching into the
 * package's source for its version or its SUPPORTED_SCHEMA_VERSIONS.
 */
function version(siteDir: string | undefined): number {
	console.log(`pm-docs-site ${packageVersion()}`);
	console.log(`schemaVersions ${SUPPORTED_SCHEMA_VERSIONS.join(', ')}`);

	if (siteDir === undefined) return 0;

	const manifest = siteManifest(siteDir);

	if (!manifest.ok) {
		console.log(`site ${siteDir}: ${manifest.reason === 'missing' ? 'no package.json' : 'package.json is not valid JSON'}`);
		return 0;
	}

	const spec = dependency(manifest.pkg);

	if (spec === undefined) {
		console.log(`site ${siteDir}: @purview-dev/pm-docs-site is not a dependency`);
		return 0;
	}
	if (!spec.startsWith('file:') && !spec.startsWith('link:')) {
		console.log(`site ${siteDir}: @purview-dev/pm-docs-site ${spec}`);
		return 0;
	}

	const linked = linkedVersion(siteDir, spec);

	console.log(`site ${siteDir}: @purview-dev/pm-docs-site ${linked ? `${linked} (${spec})` : `${spec} (unreadable)`}`);

	return 0;
}

/** The problems check finds, one line each. */
function problems(options: ResolvedOptions): string[] {
	const found: string[] = [];

	if (!existsSync(options.planning)) {
		found.push(`No plan export at ${options.planning}. Run the pm-export skill to write planning.json.`);
	} else {
		try {
			parseExport(readFileSync(options.planning, 'utf8'), options.planning);
		} catch (error) {
			found.push((error as Error).message);
		}
	}

	for (const source of options.docs?.sources ?? []) {
		const base = resolve(options.docs?.root ?? '.', source.base);
		if (!existsSync(base)) found.push(`docs source "${source.label}": no folder at ${base}`);
	}

	return found;
}

async function main(): Promise<number | null> {
	const argv = process.argv.slice(2);

	// Asking for help is not an error: print the commands and exit 0.
	if (argv.includes('--help') || argv.includes('-h') || argv[0] === 'help') {
		console.log(HELP);
		return 0;
	}

	if (argv[0] === '--version' || argv[0] === 'version') {
		return version(argv[1] === undefined ? undefined : resolve(argv[1]));
	}

	if (argv[0] === 'peers') {
		if (argv.length === 2 && argv[1] === 'architecture') {
			console.log(INSTALL_COMMAND);
			return 0;
		}

		console.error(USAGE);
		return 2;
	}

	let parsed: ReturnType<typeof parse>;

	// A bad argument (an unknown option such as --help, or a flag with no value)
	// is a usage error: name it, then print the usage, as an unknown command does.
	try {
		parsed = parse(argv, process.env);
	} catch (error) {
		console.error((error as Error).message);
		console.error(USAGE);
		return 2;
	}

	const { command, siteDir, flags, server } = parsed;

	if (command !== 'dev' && command !== 'build' && command !== 'check') {
		console.error(USAGE);
		return 2;
	}

	const { options, configFile } = await loadSiteOptions(siteDir, flags);

	if (command === 'check') {
		const resolved = resolveOptions(options, siteDir);
		const found = problems(resolved);

		for (const line of found) console.error(`pm-docs-site: ${line}`);

		// A pinned or ranged spec stops following new releases, so it is a
		// warning, never a failure: check still proves the export and the sources.
		const manifest = siteManifest(siteDir);
		const spec = manifest.ok ? dependency(manifest.pkg) : undefined;

		if (spec !== undefined && !followsLatest(spec)) {
			console.error(`pm-docs-site: warn: @purview-dev/pm-docs-site is pinned (${spec}); set it to "latest" so the site follows new releases`);
		}

		if (found.length) return 1;

		const { schemaVersion } = JSON.parse(readFileSync(resolved.planning, 'utf8'));
		const sources = resolved.docs?.sources.length ?? 0;
		console.log(
			`pm-docs-site: ok (${packageVersion()}, ${resolved.planning}, schemaVersion ${schemaVersion}, ${sources} docs source${sources === 1 ? '' : 's'})`,
		);
		return 0;
	}

	const astro = await import('astro');
	const inline: AstroInlineConfig = { root: siteDir, server };

	if (!configFile) {
		const { default: pmDocsSite } = await import('./index.ts');
		Object.assign(inline, { configFile: false, integrations: [pmDocsSite(options)] });
	}

	if (command === 'build') {
		await astro.build(inline);
		return 0;
	}

	disableUpdateCheck(process.env);
	await astro.dev(inline);
	// The dev server keeps the process alive until it is stopped.
	return null;
}

main().then(
	(code) => {
		if (code !== null) process.exitCode = code;
	},
	(error) => {
		console.error(error instanceof Error ? error.message : error);
		process.exitCode = 1;
	},
);
