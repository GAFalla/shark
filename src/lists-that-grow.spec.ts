import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// A list that grows is read a page at a time: see "Lists that grow" in AGENTS.md. A read model's
// method that answers with a list either takes a page or a limit, or is listed here with the
// reason its list stays short.

const staysShort: Record<string, string> = {
	'AccountReadModel.membershipsOf': 'the workspaces one person belongs to',
	'WorkspaceReadModel.listFor': 'the workspaces one person belongs to',
	'InvitationReadModel.openTo': 'the invitations one person has not answered; they expire',
	'InvitationReadModel.openInWorkspace': 'the invitations nobody has answered; they expire',
	'MemberReadModel.listInWorkspace':
		'the people in one workspace; page it, with a search, before a workspace has hundreds'
};

const methods = globSync('src/lib/server/*/application/ports/*-read-model.ts').flatMap((file) => {
	const source = readFileSync(file, 'utf8');
	const [, type] = /export type (\w+ReadModel) = \{/.exec(source) ?? [];
	return [...source.matchAll(/^\t(\w+)\(([^)]*)\): Promise<([^;]*)>;/gm)].map(
		([, method, takes, answers]) => ({ name: `${type}.${method}`, takes, answers })
	);
});

const unbounded = methods
	.filter(({ answers }) => answers.includes('[]'))
	.filter(({ takes }) => !/\blimit\b/.test(takes))
	.map(({ name }) => name)
	.sort();

test('the read models are found', () => {
	expect(methods.map(({ name }) => name)).toContain('NoteReadModel.pageInWorkspace');
});

test('every list has pages or a limit, or stays short', () => {
	expect(
		unbounded.filter((name) => !(name in staysShort)),
		'Take a PageRequest and answer with a PageSlice (src/lib/server/shared/paging.ts)'
	).toEqual([]);
	expect(Object.keys(staysShort).filter((name) => !unbounded.includes(name))).toEqual([]);
});
