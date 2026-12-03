// Writes a feature, command or query in the shape described under "Architecture" in AGENTS.md,
// so the structure is never typed by hand.
//
//   pnpm make:feature <feature> <Entity>   e.g. pnpm make:feature invoices Invoice
//   pnpm make:command <feature> <name>     e.g. pnpm make:command notes archive-note
//   pnpm make:query <feature> <name>       e.g. pnpm make:query notes search-notes
//
// A command is given the feature's repository and a query its read model, and each is plugged
// into the feature's index.ts.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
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
const camel = (text: string) => text.replace(/^./, (letter) => letter.toLowerCase());
const toKebab = (text: string) => text.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase();
const article = (word: string) => (/^[AEIOU]/.test(word) ? 'an' : 'a');

if (!feature || !kebab.test(feature)) fail('Give the feature as lower-case words joined by -.');
const root = join('src/lib/server', feature);
const indexPath = join(root, 'index.ts');

/** Writes a new file, refusing to overwrite one. Returns its path. */
function create(path: string, content: string) {
	if (existsSync(path)) fail(`${path} already exists.`);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, content);
	return path;
}

/** A port of the feature: its type, the file it lives in, and the name index.ts gives it. */
function portOf(suffix: 'Repository' | 'ReadModel') {
	if (!existsSync(root)) fail(`There is no feature at ${root}. Make it with pnpm make:feature.`);
	const folder = join(root, 'application/ports');
	const fileSuffix = suffix === 'Repository' ? '-repository.ts' : '-read-model.ts';
	const file = readdirSync(folder).find((entry) => entry.endsWith(fileSuffix));
	if (!file) fail(`There is no *${fileSuffix} in ${folder}.`);
	const type = new RegExp(`export type (\\w+${suffix}) =`).exec(
		readFileSync(join(folder, file), 'utf8')
	)?.[1];
	if (!type) fail(`Could not find the ${suffix} type in ${join(folder, file)}.`);
	return { type, file: file.replace(/\.ts$/, ''), variable: camel(type) };
}

/** Adds lines to index.ts: an import after the last import, a line after the last match. */
function insert(lines: string[], importLine: string, line: string, after: RegExp) {
	lines.splice(lines.findLastIndex((entry) => entry.startsWith('import ')) + 1, 0, importLine);
	const anchor = lines.findLastIndex((entry) => after.test(entry));
	const firstExport = lines.findIndex((entry) => entry.startsWith('export '));
	lines.splice(anchor >= 0 ? anchor + 1 : firstExport, 0, line);
}

/** Plugs a use case into index.ts, creating the port's adapter there first if it is not yet. */
function plugIn(useCase: string, folder: 'commands' | 'queries', port: ReturnType<typeof portOf>) {
	const lines = readFileSync(indexPath, 'utf8').split('\n');

	if (!lines.some((line) => line.startsWith(`const ${port.variable} =`))) {
		insert(
			lines,
			`import { makeDrizzle${port.type} } from './infrastructure/drizzle-${port.file}.ts';`,
			`const ${port.variable} = makeDrizzle${port.type}(db);`,
			/^const \w+ = makeDrizzle/
		);
	}

	insert(
		lines,
		`import { make${pascal(useCase)} } from './application/${folder}/${useCase}.ts';`,
		`export const ${camel(pascal(useCase))} = make${pascal(useCase)}({ ${port.variable} });`,
		/^export const /
	);

	writeFileSync(indexPath, lines.join('\n'));
	return indexPath;
}

const written: string[] = [];

if (kind === 'feature') {
	const entity = name;
	if (!entity || !/^[A-Z][A-Za-z0-9]*$/.test(entity)) {
		fail('Give the entity as one word in PascalCase, such as Invoice.');
	}
	if (existsSync(root)) fail(`${root} already exists.`);
	const file = toKebab(entity);
	const readModel = `${camel(entity)}ReadModel`;
	const listName = `List${pascal(feature)}`;

	written.push(
		create(
			join(root, 'domain', `${file}.ts`),
			`/** TODO: what ${article(entity)} ${entity} is, in the app's own words. */
export type ${entity} = {
	readonly id: string;
};
`
		),
		create(
			join(root, 'application/ports', `${file}-repository.ts`),
			`import type { ${entity} } from '../../domain/${file}.ts';

// The write side: what commands need to change ${feature}, and to read what they decide on.
// infrastructure/ implements it; tests pass a fake. Each command asks only for the methods it
// calls, with Pick<${entity}Repository, …>.

export type ${entity}Repository = {
	/** The ${entity.toLowerCase()} with this id, if it belongs to this user. */
	getOwned(ownerId: string, id: string): Promise<${entity} | undefined>;
};
`
		),
		create(
			join(root, 'application/ports', `${file}-read-model.ts`),
			`import type { ${entity} } from '../../domain/${file}.ts';

// The read side: what queries need to show ${feature}. It returns what a screen needs, which may
// be more than the domain type. It never changes anything.

export type ${entity}ReadModel = {
	/** The ${feature} that belong to this user. */
	listOwnedBy(ownerId: string): Promise<${entity}[]>;
};
`
		),
		create(
			join(root, 'application/queries', `list-${feature}.ts`),
			`import type { Actor } from '#lib/server/shared/actor.ts';
import type { ${entity}ReadModel } from '../ports/${file}-read-model.ts';

/** The actor's own ${feature}. Nobody else's. */
export function make${listName}({
	${readModel}
}: {
	${readModel}: Pick<${entity}ReadModel, 'listOwnedBy'>;
}) {
	return (actor: Actor) => ${readModel}.listOwnedBy(actor.id);
}
`
		),
		create(
			join(root, 'infrastructure', `drizzle-${file}-repository.ts`),
			`import type { Database } from '#lib/server/db/index.ts';
import type { ${entity}Repository } from '../application/ports/${file}-repository.ts';

/**
 * The ${entity.toLowerCase()} repository on Postgres. Add the table to
 * src/lib/server/db/app.schema.ts, then write each method. Check ownership inside the query.
 */
export function makeDrizzle${entity}Repository(_db: Database): ${entity}Repository {
	return {
		getOwned: () => Promise.reject(new Error('Not written yet'))
	};
}
`
		),
		create(
			join(root, 'infrastructure', `drizzle-${file}-read-model.ts`),
			`import type { Database } from '#lib/server/db/index.ts';
import type { ${entity}ReadModel } from '../application/ports/${file}-read-model.ts';

/**
 * The ${entity.toLowerCase()} read model on Postgres. Add the table to
 * src/lib/server/db/app.schema.ts, then write each method. Decide who sees what inside the query.
 */
export function makeDrizzle${entity}ReadModel(_db: Database): ${entity}ReadModel {
	return {
		listOwnedBy: () => Promise.reject(new Error('Not written yet'))
	};
}
`
		),
		create(
			indexPath,
			`import { db } from '#lib/server/db/index.ts';
import { make${listName} } from './application/queries/list-${feature}.ts';
import { makeDrizzle${entity}ReadModel } from './infrastructure/drizzle-${file}-read-model.ts';

// The ${feature} feature as the rest of the app sees it. Entry points import from this file
// only. This is also where the adapters are plugged into the use cases.

const ${readModel} = makeDrizzle${entity}ReadModel(db);

export const ${camel(listName)} = make${listName}({ ${readModel} });

export type { ${entity} } from './domain/${file}.ts';
`
		)
	);
} else if (kind === 'command' || kind === 'query') {
	if (!name || !kebab.test(name)) fail(`Give the ${kind} as lower-case words joined by -.`);
	const folder = kind === 'command' ? 'commands' : 'queries';
	const port = portOf(kind === 'command' ? 'Repository' : 'ReadModel');
	const todo =
		kind === 'command'
			? `// TODO: load what you decide on and make the change through the repository. Throw an
		// error from src/lib/server/shared/errors.ts when something is missing or not theirs.`
			: `// TODO: ask the read model for what the actor may see.`;

	written.push(
		create(
			join(root, 'application', folder, `${name}.ts`),
			`import type { Actor } from '#lib/server/shared/actor.ts';
import type { ${port.type} } from '../ports/${port.file}.ts';

/** TODO: what this does, from the user's point of view. */
export function make${pascal(name)}({
	${port.variable}
}: {
	${port.variable}: Pick<${port.type}, never>;
}) {
	return async (actor: Actor) => {
		${todo}
	};
}
`
		),
		create(
			join(root, 'application', folder, `${name}.spec.ts`),
			`import { describe, test } from 'vitest';

// Test the ${kind} with a fake: pass an object with just the methods it picks.

describe('${name.replaceAll('-', ' ')}', () => {
	test.todo('does what it says for the actor');
	test.todo("refuses what is not the actor's");
});
`
		),
		plugIn(name, folder, port)
	);
} else {
	fail(kind ? `Unknown kind "${kind}".` : 'Say what to make.');
}

// Lays the files out the way the rest of the code is, whatever the names' lengths.
execFileSync('pnpm', ['exec', 'prettier', '--write', ...new Set(written)], { stdio: 'ignore' });

console.log(`Written:\n${written.map((path) => `  ${path}`).join('\n')}`);
if (kind !== 'feature') console.log('\nFill in the TODOs. Lint reports what is left unfinished.');
