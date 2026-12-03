import { readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { testActor } from '#lib/server/shared/testing.ts';
import { mayOpen, pagePermissions } from './page-permissions.ts';

describe('page permissions', () => {
	test('list every section in src/routes/(app)/', () => {
		const sections = readdirSync('src/routes/(app)', { withFileTypes: true })
			.filter((entry) => entry.isDirectory())
			.map((entry) => `/(app)/${entry.name}`);
		const unlisted = sections.filter((section) => !(section in pagePermissions));
		expect(unlisted, 'Add these to src/lib/server/page-permissions.ts').toEqual([]);
	});

	test('a section decides for the pages inside it', () => {
		expect(mayOpen(testActor('Mo'), '/(app)/notes')).toBe(true);
		expect(mayOpen(testActor('Mo'), '/(app)/notes/[id]')).toBe(true);
		expect(mayOpen(testActor('Mo'), '/(app)')).toBe(true);
	});

	test('an unlisted section is refused', () => {
		expect(mayOpen(testActor('Olu', 'owner'), '/(app)/reports')).toBe(false);
	});

	test('pages outside (app) are not covered', () => {
		expect(mayOpen(testActor('Mo'), '/(staff)/staff')).toBe(true);
	});
});
