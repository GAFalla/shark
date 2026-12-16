import { describe, expect, test } from 'vitest';
import { testActor, workspaceA, workspaceB } from '#lib/server/shared/testing.ts';
import { canDeleteNote, canUndoDeletingNote } from './note-policy.ts';

const ada = testActor('Ada', 'member');
const adasNote = { workspaceId: workspaceA, authorId: ada.id };

describe('who may delete a note', () => {
	test('whoever wrote it', () => {
		expect(canDeleteNote(ada, adasNote)).toBe(true);
	});

	test('not another member', () => {
		expect(canDeleteNote(testActor('Bob', 'member'), adasNote)).toBe(false);
	});

	test("the workspace's owners and admins", () => {
		expect(canDeleteNote(testActor('Olu', 'owner'), adasNote)).toBe(true);
		expect(canDeleteNote(testActor('Ari', 'admin'), adasNote)).toBe(true);
	});

	test('nobody from another workspace, whatever their role there', () => {
		expect(canDeleteNote(testActor('Ada', 'owner', workspaceB), adasNote)).toBe(false);
	});
});

describe('who can undo deleting a note', () => {
	test('whoever wrote it', () => {
		expect(canUndoDeletingNote(ada, adasNote)).toBe(true);
	});

	test('not an owner or admin who deleted it for them', () => {
		expect(canUndoDeletingNote(testActor('Olu', 'owner'), adasNote)).toBe(false);
	});

	test('not its author from another workspace', () => {
		expect(canUndoDeletingNote(testActor('Ada', 'owner', workspaceB), adasNote)).toBe(false);
	});
});
