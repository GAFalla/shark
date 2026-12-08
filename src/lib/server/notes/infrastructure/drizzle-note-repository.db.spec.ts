import { describe, expect, test } from 'vitest';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { noteId, noteText, type Note } from '../domain/note.ts';
import { makeDrizzleNoteRepository } from './drizzle-note-repository.ts';

// Which workspace a note is in is decided in SQL, so it is tested against Postgres.

describe('the Drizzle note repository', () => {
	test('finds a note only inside its own workspace', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const ada = await addTestActor(tx, 'Ada');
			const cid = await addTestActor(tx, 'Cid');
			const note: Note = {
				id: noteId(newUuid()),
				workspaceId: ada.workspace.id,
				authorId: ada.id,
				text: noteText('Ada’s note')
			};
			await repository.add(note);

			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toEqual(note);
			expect(await repository.getInWorkspace(cid.workspace.id, note.id)).toBeUndefined();

			await repository.delete(cid.workspace.id, note.id);
			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toEqual(note);

			await repository.delete(ada.workspace.id, note.id);
			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toBeUndefined();
		}));
});
