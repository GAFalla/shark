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

			expect(await readModel.listInWorkspace(ada.workspace.id)).toEqual([
				{ ...bobs, authorName: 'Bob' }
			]);
		}));

	test('lists every note with its owner for site admins', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestActor(tx, 'Ada');
			const adas = aNote(ada, 'Ada’s note');
			await repository.add(adas);

			expect(await readModel.listAllWithOwners()).toContainEqual({
				id: adas.id,
				text: adas.text,
				owner: ada.email
			});
		}));
});
