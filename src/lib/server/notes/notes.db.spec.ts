import { expect, test } from 'vitest';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeNotes } from './index.ts';

// The whole feature, wired as the app wires it but on a transaction that is rolled back: the
// real use cases, the real adapters and Postgres, with no mocks.

test('notes are shared in a workspace, and only their author or an owner may delete them', () =>
	inRolledBackTransaction(async (tx) => {
		const notes = makeNotes({ db: tx, newId: newUuid });
		const ada = await addTestActor(tx, 'Ada'); // owns her workspace
		const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
		const cid = await addTestActor(tx, 'Cid'); // in a workspace of their own

		const note = await notes.addNote(bob, { text: '  Buy milk ' });

		expect((await notes.listWorkspaceNotes(ada)).notes).toEqual([
			{ id: note.id, text: 'Buy milk', author: 'Bob', mine: false, canDelete: true }
		]);
		expect((await notes.listWorkspaceNotes(bob)).notes).toEqual([
			{ id: note.id, text: 'Buy milk', author: 'Bob', mine: true, canDelete: true }
		]);
		expect((await notes.listWorkspaceNotes(cid)).notes).toEqual([]);

		await expect(notes.deleteNote(cid, { id: note.id })).rejects.toBeInstanceOf(NotFoundError);
		const other = await addTestActor(tx, 'Dee', { workspace: ada.workspace });
		await expect(notes.deleteNote(other, { id: note.id })).rejects.toBeInstanceOf(ForbiddenError);

		await notes.deleteNote(ada, { id: note.id });
		expect((await notes.listWorkspaceNotes(bob)).notes).toEqual([]);
	}));

test('someone who deletes their own note can undo it, and what an owner deletes is gone', () =>
	inRolledBackTransaction(async (tx) => {
		const notes = makeNotes({ db: tx, newId: newUuid });
		const ada = await addTestActor(tx, 'Ada'); // owns her workspace
		const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
		const texts = async () => (await notes.listWorkspaceNotes(ada)).notes.map(({ text }) => text);
		const note = await notes.addNote(bob, { text: 'Buy milk' });

		await notes.deleteNote(bob, { id: note.id });
		expect(await texts()).toEqual([]);
		await expect(notes.restoreNote(ada, { id: note.id })).rejects.toBeInstanceOf(NotFoundError);
		await notes.restoreNote(bob, { id: note.id });
		expect(await texts()).toEqual(['Buy milk']);

		await notes.deleteNote(ada, { id: note.id });
		await expect(notes.restoreNote(bob, { id: note.id })).rejects.toBeInstanceOf(NotFoundError);
	}));
