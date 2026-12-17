import { describe, expect, test } from 'vitest';
import { addTestActor, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import type { Actor } from '#lib/server/shared/actor.ts';
import { newUuid } from '#lib/server/uuid.ts';
import { noteId, noteText, type Note } from '../domain/note.ts';
import { makeDrizzleNoteReadModel } from './drizzle-note-read-model.ts';
import { makeDrizzleNoteRepository } from './drizzle-note-repository.ts';

// Who may see which notes is decided in SQL, so it is tested against Postgres.

const aNote = (author: Actor, text: string): Note => ({
	id: noteId(newUuid()),
	workspaceId: author.workspace.id,
	authorId: author.id,
	text: noteText(text)
});

describe('the Drizzle note read model', () => {
	test("lists the workspace's notes, with their authors, and nobody else's", () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestActor(tx, 'Ada');
			const bob = await addTestActor(tx, 'Bob', { workspace: ada.workspace });
			const cid = await addTestActor(tx, 'Cid');
			const bobs = aNote(bob, 'Bob’s note');
			await repository.add(bobs);
			await repository.add(aNote(cid, 'Cid’s note'));

			expect(await readModel.pageInWorkspace(ada.workspace.id, { limit: 10 })).toEqual({
				rows: [{ ...bobs, authorName: 'Bob' }],
				more: false
			});
		}));

	test('goes through them a page at a time, newest first, leaving out deleted ones', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestActor(tx, 'Ada');
			const notes: Note[] = [];
			// Written in one transaction, they all have the same time: only their ids tell them apart.
			for (const text of ['1', '2', 'deleted', '3', '4', '5']) {
				const note = aNote(ada, text);
				await repository.add(note);
				if (text === 'deleted') await repository.setAside(ada.workspace.id, note.id, new Date());
				else notes.push(note);
			}
			const page = async (place: { before?: Note; after?: Note }) => {
				const { rows, more } = await readModel.pageInWorkspace(ada.workspace.id, {
					limit: 2,
					before: place.before?.id,
					after: place.after?.id
				});
				return { texts: rows.map(({ text }) => text), more };
			};

			expect(await page({})).toEqual({ texts: ['5', '4'], more: true });
			expect(await page({ before: notes[3] })).toEqual({ texts: ['3', '2'], more: true });
			expect(await page({ before: notes[1] })).toEqual({ texts: ['1'], more: false });
			expect(await page({ after: notes[0] })).toEqual({ texts: ['3', '2'], more: true });
			expect(await page({ after: notes[2] })).toEqual({ texts: ['5', '4'], more: false });
		}));

	test('lists every note with its owner for staff', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestActor(tx, 'Ada');
			const adas = aNote(ada, 'Ada’s note');
			await repository.add(adas);

			expect((await readModel.pageAllWithOwners({ limit: 10 })).rows).toContainEqual({
				id: adas.id,
				text: adas.text,
				owner: ada.email
			});
		}));
});
