// Writes a feature, command or query in the shape described under "Architecture" in AGENTS.md,
// so the structure is never typed by hand.
//
//   pnpm make:feature <feature> <Entity>   e.g. pnpm make:feature invoices Invoice
//   pnpm make:command <feature> <name>     e.g. pnpm make:command notes archive-note
//   pnpm make:query <feature> <name>       e.g. pnpm make:query notes search-notes
//
// A command is given the feature's repository and a query its read model, and each is plugged
// into the wiring function in the feature's index.ts.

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
/** An entity's name as words in a sentence: AuditEntry → "audit entry". */
const words = (entity: string) => toKebab(entity).replace(/-/g, ' ');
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

/** Plugs a use case into the wiring function in index.ts, adding the port's adapter if needed. */
function plugIn(useCase: string, folder: 'commands' | 'queries', port: ReturnType<typeof portOf>) {
	const lines = readFileSync(indexPath, 'utf8').split('\n');
	const addImport = (line: string) =>
		lines.splice(lines.findLastIndex((entry) => entry.startsWith('import ')) + 1, 0, line);

	const wiring = lines.findIndex((line) => /^export function make\w+\(deps/.test(line));
	const returnLine = lines.findIndex((line, index) => index > wiring && line === '\treturn {');
	if (wiring < 0 || returnLine < 0) fail(`Could not find the wiring function in ${indexPath}.`);

	if (!lines.some((line) => line.startsWith(`\tconst ${port.variable} =`))) {
		addImport(
			`import { makeDrizzle${port.type} } from './infrastructure/drizzle-${port.file}.ts';`
		);
		// Adapters go just before the blank line above `return {`.
		const at = lines.findIndex((line, index) => index > wiring && line === '\treturn {') - 1;
		lines.splice(at, 0, `\tconst ${port.variable} = makeDrizzle${port.type}(deps.db);`);
	}

	addImport(`import { make${pascal(useCase)} } from './application/${folder}/${useCase}.ts';`);
	const close = lines.findIndex(
		(line, index) => index > wiring && line === '\t};' && lines[index - 1] !== '\treturn {'
	);
	const last = close - 1;
	if (!lines[last].endsWith(',')) lines[last] += ',';
	lines.splice(
		close,
		0,
		`\t\t${camel(pascal(useCase))}: make${pascal(useCase)}({ ${port.variable} })`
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
	const wiring = `make${pascal(feature)}`;

	written.push(
		create(
			join(root, 'domain', `${file}.ts`),
			`import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { isUuid } from '#lib/server/shared/ids.ts';

export type ${entity}Id = Brand<string, '${entity}Id'>;

/** TODO: what ${article(entity)} ${entity} is, in the app's own words. */
export type ${entity} = {
	readonly id: ${entity}Id;
};

/** Checks that a value is ${article(entity)} ${words(entity)} id. */
export function ${camel(entity)}Id(value: string): ${entity}Id {
	if (!isUuid(value)) throw new ValidationError('${article(entity).replace(/^./, (letter) => letter.toUpperCase())} ${words(entity)} id must be a UUID');
	return value as ${entity}Id;
}
`
		),
		create(
			join(root, 'application/ports', `${file}-repository.ts`),
			`import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { ${entity}, ${entity}Id } from '../../domain/${file}.ts';

// The write side: what commands need to change ${feature}, and to read what they decide on.
// infrastructure/ implements it; tests pass a fake. Each command asks only for the methods it
// calls, with Pick<${entity}Repository, …>.

export type ${entity}Repository = {
	/** The ${words(entity)} with this id, if it is in this workspace. */
	getInWorkspace(workspaceId: WorkspaceId, id: ${entity}Id): Promise<${entity} | undefined>;
};
`
		),
		create(
			join(root, 'application/ports', `${file}-read-model.ts`),
			`import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { PageRequest, PageSlice } from '#lib/server/shared/paging.ts';
import type { ${entity}, ${entity}Id } from '../../domain/${file}.ts';

// The read side: what queries need to show ${feature}. It returns what a screen needs, which may
// be more than the domain type. It never changes anything.

export type ${entity}ReadModel = {
	/** A page of the workspace's ${feature}, newest first. */
	pageInWorkspace(
		workspaceId: WorkspaceId,
		page: PageRequest<${entity}Id>
	): Promise<PageSlice<${entity}>>;
};
`
		),
		create(
			join(root, 'application/queries', `list-${feature}.ts`),
			`import type { Actor } from '#lib/server/shared/actor.ts';
import { readPage, type PageInput } from '#lib/server/shared/paging.ts';
import { ${camel(entity)}Id } from '../../domain/${file}.ts';
import type { ${entity}ReadModel } from '../ports/${file}-read-model.ts';

/** A page of the ${feature} in the actor's workspace, newest first. */
export function make${listName}({
	${readModel}
}: {
	${readModel}: Pick<${entity}ReadModel, 'pageInWorkspace'>;
}) {
	return async (actor: Actor, input: PageInput = {}) => {
		const { rows, newer, older } = await readPage(input, {
			read: ${camel(entity)}Id,
			load: (page) => ${readModel}.pageInWorkspace(actor.workspace.id, page),
			write: ({ id }) => id
		});
		return { ${camel(pascal(feature))}: rows, newer, older };
	};
}
`
		),
		create(
			join(root, 'infrastructure', `drizzle-${file}-repository.ts`),
			`import type { Database } from '#lib/server/db/index.ts';
import type { ${entity}Repository } from '../application/ports/${file}-repository.ts';

/**
 * The ${words(entity)} repository on Postgres. Add the table to
 * src/lib/server/db/app.schema.ts (with an organization_id column, its columns typed with
 * $type<${entity}Id>(), and workspaceRows() first in its extra config), then write each method.
 * Run each method's queries in inWorkspace(db, workspaceId, (tx) => …) from
 * #lib/server/db/scope.ts, or the table looks empty, and check ownership inside the query too.
 */
export function makeDrizzle${entity}Repository(_db: Database): ${entity}Repository {
	return {
		getInWorkspace: () => Promise.reject(new Error('Not written yet'))
	};
}
`
		),
		create(
			join(root, 'infrastructure', `drizzle-${file}-read-model.ts`),
			`import type { Database } from '#lib/server/db/index.ts';
import type { ${entity}ReadModel } from '../application/ports/${file}-read-model.ts';

/**
 * The ${words(entity)} read model on Postgres. Add the table to
 * src/lib/server/db/app.schema.ts, then write each method. Run its queries in
 * inWorkspace(db, workspaceId, (tx) => …) from #lib/server/db/scope.ts, decide who sees what
 * inside the query too, and read a page with slicePage from #lib/server/db/paging.ts.
 */
export function makeDrizzle${entity}ReadModel(_db: Database): ${entity}ReadModel {
	return {
		pageInWorkspace: () => Promise.reject(new Error('Not written yet'))
	};
}
`
		),
		create(
			indexPath,
			`import { db as appDatabase, type Database } from '#lib/server/db/index.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { make${listName} } from './application/queries/list-${feature}.ts';
import { makeDrizzle${entity}ReadModel } from './infrastructure/drizzle-${file}-read-model.ts';

// The ${feature} feature as the rest of the app sees it. Entry points import from this file only.

/**
 * Plugs the adapters into the use cases. \`db\` is the app's database or a transaction inside it.
 * A command that creates something takes \`newId: deps.newId\`.
 */
export function ${wiring}(deps: { db: Database; newId: IdGenerator }) {
	const ${readModel} = makeDrizzle${entity}ReadModel(deps.db);

	return {
		${camel(listName)}: make${listName}({ ${readModel} })
	};
}

/** The ${feature} feature on the app's database, for the entry points. */
export const ${camel(pascal(feature))} = ${wiring}({ db: appDatabase, newId: newUuid });

export type { ${entity}, ${entity}Id } from './domain/${file}.ts';
/** The rules for valid input, which the forms' schemas repeat (src/validation-rules.db.spec.ts). */
export { ${camel(entity)}Id } from './domain/${file}.ts';
`
		)
	);
} else if (kind === 'command' || kind === 'query') {
	if (!name || !kebab.test(name)) fail(`Give the ${kind} as lower-case words joined by -.`);
	const folder = kind === 'command' ? 'commands' : 'queries';
	const port = portOf(kind === 'command' ? 'Repository' : 'ReadModel');
	const todo =
		kind === 'command'
			? `// TODO: take an input object of plain values and check them with the domain's functions.
		// Load what you decide on and make the change through the repository. Throw an error
		// from src/lib/server/shared/errors.ts when something is missing or not theirs.`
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
if (kind === 'feature') {
	console.log(
		`\nNext: add a "${feature}" resource to src/lib/server/shared/permissions.ts and grant it to the` +
			` roles that need it, and list its pages in src/lib/server/page-permissions.ts.` +
			`\nPut each form's schema in a *.schema.ts file beside its page, export each domain check` +
			` it repeats from index.ts, and list its fields in src/validation-rules.db.spec.ts` +
			` (the test prints the entries to fill in).`
	);
}
