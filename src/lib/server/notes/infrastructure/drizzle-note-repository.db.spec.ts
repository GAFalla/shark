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

	test('sets a note aside and puts it back, only inside its own workspace', () =>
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
			expect(await repository.getSetAside(ada.workspace.id, note.id)).toBeUndefined();

			await repository.setAside(cid.workspace.id, note.id, new Date());
			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toEqual(note);

			await repository.setAside(ada.workspace.id, note.id, new Date());
			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toBeUndefined();
			expect(await repository.getSetAside(ada.workspace.id, note.id)).toEqual(note);
			expect(await repository.getSetAside(cid.workspace.id, note.id)).toBeUndefined();

			await repository.restore(cid.workspace.id, note.id);
			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toBeUndefined();

			await repository.restore(ada.workspace.id, note.id);
			expect(await repository.getInWorkspace(ada.workspace.id, note.id)).toEqual(note);
		}));

	test('clears out only the notes set aside before a time', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const ada = await addTestActor(tx, 'Ada');
			const add = async (text: string) => {
				const note: Note = {
					id: noteId(newUuid()),
					workspaceId: ada.workspace.id,
					authorId: ada.id,
					text: noteText(text)
				};
				await repository.add(note);
				return note;
			};
			const [kept, old, recent] = [await add('Kept'), await add('Old'), await add('Recent')];
			await repository.setAside(ada.workspace.id, old.id, new Date('2020-01-01T10:00:00Z'));
			await repository.setAside(ada.workspace.id, recent.id, new Date('2020-01-01T12:00:00Z'));

			await repository.deleteSetAside(new Date('2020-01-01T11:00:00Z'));

			expect(await repository.getInWorkspace(ada.workspace.id, kept.id)).toEqual(kept);
			expect(await repository.getSetAside(ada.workspace.id, old.id)).toBeUndefined();
			expect(await repository.getSetAside(ada.workspace.id, recent.id)).toEqual(recent);
		}));
});
