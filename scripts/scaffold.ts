// Writes a feature, command or query in the shape described under "Architecture" in AGENTS.md,
// so the structure is never typed by hand.
//
//   pnpm make:feature <feature> <Entity>   e.g. pnpm make:feature invoices Invoice
//   pnpm make:command <feature> <name>     e.g. pnpm make:command notes archive-note
//   pnpm make:query <feature> <name>       e.g. pnpm make:query notes search-notes
//
// A command or query is also plugged into the feature's index.ts.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [kind, feature, name] = process.argv.slice(2);

const usage = `Usage:
  pnpm make:feature <feature> <Entity>   e.g. pnpm make:feature invoices Invoice
  pnpm make:command <feature> <name>     e.g. pnpm make:command notes archive-note
  pnpm make:query <feature> <name>       e.g. pnpm make:query notes search-notes`;

function fail(message: string): never {
	console.error(`${message}\n\n${usage}`);
	process.exit(1);
}

const kebab = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const pascal = (text: string) =>
	text.replace(/(^|-)([a-z0-9])/g, (_, _dash: string, letter: string) => letter.toUpperCase());
const camel = (text: string) => pascal(text).replace(/^./, (letter) => letter.toLowerCase());
const toKebab = (text: string) => text.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase();

if (!feature || !kebab.test(feature)) fail('Give the feature as lower-case words joined by -.');
const root = join('src/lib/server', feature);

/** Writes a new file, refusing to overwrite one. Returns its path. */
function create(path: string, content: string) {
	if (existsSync(path)) fail(`${path} already exists.`);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, content);
	return path;
}

/** Adds an import and an export for a use case to the feature's index.ts. */
function plugIn(useCase: string, folder: 'commands' | 'queries', file: string, store: string) {
	const indexPath = join(root, 'index.ts');
	const lines = readFileSync(indexPath, 'utf8').split('\n');

	const lastImport = lines.findLastIndex((line) => line.startsWith('import '));
	lines.splice(
		lastImport + 1,
		0,
		`import { make${pascal(useCase)} } from './application/${folder}/${file}.ts';`
	);

	const exportLine = `export const ${camel(useCase)} = make${pascal(useCase)}({ ${store} });`;
	const lastExport = lines.findLastIndex((line) => line.startsWith('export const '));
	const typeExport = lines.findIndex((line) => line.startsWith('export type '));
	lines.splice(lastExport >= 0 ? lastExport + 1 : typeExport, 0, exportLine);

	writeFileSync(indexPath, lines.join('\n'));
	return indexPath;
}

/** The feature's store type and the name index.ts gives the store. */
function storeOf() {
	if (!existsSync(root)) fail(`There is no feature at ${root}. Make it with pnpm make:feature.`);
	const ports = readFileSync(join(root, 'application/ports.ts'), 'utf8');
	const index = readFileSync(join(root, 'index.ts'), 'utf8');
	const type = /export type (\w+Store) =/.exec(ports)?.[1];
	const variable = /const (\w+) = makeDrizzle\w+Store\(/.exec(index)?.[1];
	if (!type || !variable)
		fail(`Could not find the store in ${root}/application/ports.ts and index.ts.`);
	return { type, variable };
}

const written: string[] = [];

if (kind === 'feature') {
	const entity = name;
	if (!entity || !/^[A-Z][A-Za-z0-9]*$/.test(entity)) {
		fail('Give the entity as one word in PascalCase, such as Invoice.');
	}
	if (existsSync(root)) fail(`${root} already exists.`);
	const file = toKebab(entity);
	const store = camel(feature);

	written.push(
		create(
			join(root, 'domain', `${file}.ts`),
			`/** TODO: what ${a(entity)} ${entity} is, in the app's own words. */
export type ${entity} = {
	readonly id: string;
};
`
		),
		create(
			join(root, 'application/ports.ts'),
			`import type { ${entity} } from '../domain/${file}.ts';

// What the ${feature} use cases need from outside the application. infrastructure/ implements
// it; tests pass a fake. Each use case asks only for the methods it calls, with Pick<…>.

export type ${entity}Store = {
	/** The ${entity.toLowerCase()} with this id, if it belongs to this user. */
	findOwnedBy(ownerId: string, id: string): Promise<${entity} | undefined>;
};
`
		),
		create(
			join(root, 'application/queries', `get-${file}.ts`),
			`import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import type { ${entity}Store } from '../ports.ts';

/** One of the actor's own ${feature}. */
export function makeGet${entity}({ ${store} }: { ${store}: Pick<${entity}Store, 'findOwnedBy'> }) {
	return async (actor: Actor, id: string) => {
		const found = await ${store}.findOwnedBy(actor.id, id);
		// Someone else's and one that does not exist look the same.
		if (!found) throw new NotFoundError('${entity}');
		return found;
	};
}
`
		),
		create(
			join(root, 'infrastructure', `drizzle-${file}-store.ts`),
			`import type { Database } from '#lib/server/db/index.ts';
import type { ${entity}Store } from '../application/ports.ts';

/**
 * The ${entity.toLowerCase()} store on Postgres. Add the table to src/lib/server/db/app.schema.ts,
 * then write each method. Check ownership inside the query, not after it.
 */
export function makeDrizzle${entity}Store(_db: Database): ${entity}Store {
	return {
		findOwnedBy: () => Promise.reject(new Error('Not written yet'))
	};
}
`
		),
		create(
			join(root, 'index.ts'),
			`import { db } from '#lib/server/db/index.ts';
import { makeGet${entity} } from './application/queries/get-${file}.ts';
import { makeDrizzle${entity}Store } from './infrastructure/drizzle-${file}-store.ts';

// The ${feature} feature as the rest of the app sees it. Entry points import from this file
// only. This is also where the adapters are plugged into the use cases.

const ${store} = makeDrizzle${entity}Store(db);

export const get${entity} = makeGet${entity}({ ${store} });

export type { ${entity} } from './domain/${file}.ts';
`
		)
	);
} else if (kind === 'command' || kind === 'query') {
	if (!name || !kebab.test(name)) fail(`Give the ${kind} as lower-case words joined by -.`);
	const folder = kind === 'command' ? 'commands' : 'queries';
	const store = storeOf();

	written.push(
		create(
			join(root, 'application', folder, `${name}.ts`),
			`import type { Actor } from '#lib/server/shared/actor.ts';
import type { ${store.type} } from '../ports.ts';

/** TODO: what this does, from the user's point of view. */
export function make${pascal(name)}({ ${store.variable} }: { ${store.variable}: Pick<${store.type}, never> }) {
	return async (actor: Actor) => {
		// TODO: ask the store for what the actor may touch. Throw an error from
		// src/lib/server/shared/errors.ts when something is missing or not theirs.
	};
}
`
		),
		create(
			join(root, 'application', folder, `${name}.spec.ts`),
			`import { describe, test } from 'vitest';

// Test the use case with a fake store: pass an object with just the methods it picks.

describe('${name.replaceAll('-', ' ')}', () => {
	test.todo('does what it says for the actor');
	test.todo("refuses what is not the actor's");
});
`
		),
		plugIn(name, folder, name, store.variable)
	);
} else {
	fail(kind ? `Unknown kind "${kind}".` : 'Say what to make.');
}

function a(word: string) {
	return /^[AEIOU]/.test(word) ? 'an' : 'a';
}

console.log(`Written:\n${written.map((path) => `  ${path}`).join('\n')}`);
if (kind !== 'feature') console.log('\nFill in the TODOs. Lint reports what is left unfinished.');
