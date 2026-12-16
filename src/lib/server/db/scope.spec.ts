import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

/**
 * The files that may reach every workspace's rows with `acrossWorkspaces`, each with its reason.
 * Tests may too. Add a file here only for work that belongs to no one workspace, such as a staff
 * page; anything a workspace's members use takes `inWorkspace`.
 */
const mayReachEveryWorkspace: Record<string, string> = {
	'src/lib/server/notes/infrastructure/drizzle-note-read-model.ts':
		'listAllWithOwners, for the staff notes page',
	'src/lib/server/notes/infrastructure/drizzle-note-repository.ts':
		'deleteSetAside, which the server runs by itself to clear out deleted notes'
};

const importsIt = /import\s*\{[^}]*\bacrossWorkspaces\b[^}]*\}\s*from/;

test('only the listed files reach across workspaces', () => {
	const users = globSync('src/**/*.{ts,svelte}')
		.filter((file) => !/\.(db\.)?spec\.ts$/.test(file))
		.filter((file) => importsIt.test(readFileSync(file, 'utf8')))
		.sort();

	expect(users).toEqual(Object.keys(mayReachEveryWorkspace).sort());
});
