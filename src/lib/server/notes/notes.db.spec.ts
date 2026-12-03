import { expect, test } from 'vitest';
import { addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { makeNotes } from './index.ts';

// The whole feature, wired as the app wires it but on a transaction that is rolled back: the
// real use cases, the real adapters and Postgres, with no mocks.

test('a user adds a note, nobody else can delete it, and they can', () =>
	inRolledBackTransaction(async (tx) => {
		const notes = makeNotes({ db: tx, newId: newUuid });
		const ada = await addTestUser(tx, 'Ada');
		const bob = await addTestUser(tx, 'Bob');

		const note = await notes.addNote(ada, { text: '  Buy milk ' });
		expect(await notes.listMyNotes(ada)).toEqual([{ id: note.id, text: 'Buy milk' }]);
		expect(await notes.listMyNotes(bob)).toEqual([]);

		await expect(notes.deleteNote(bob, { id: note.id })).rejects.toBeInstanceOf(NotFoundError);
		await notes.deleteNote(ada, { id: note.id });
		expect(await notes.listMyNotes(ada)).toEqual([]);
	}));
