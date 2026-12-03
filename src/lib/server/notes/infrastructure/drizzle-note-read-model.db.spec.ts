import { describe, expect, test } from 'vitest';
import { addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { makeDrizzleNoteReadModel } from './drizzle-note-read-model.ts';
import { makeDrizzleNoteRepository } from './drizzle-note-repository.ts';

// Who may see which notes is decided in SQL, so it is tested against Postgres.

describe('the Drizzle note read model', () => {
	test('lists only the notes that belong to the owner', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestUser(tx, 'Ada');
			const bob = await addTestUser(tx, 'Bob');
			const adas = await repository.add(ada.id, 'Ada’s note');
			await repository.add(bob.id, 'Bob’s note');

			expect(await readModel.listOwnedBy(ada.id)).toEqual([adas]);
		}));

	test('lists every note with its owner for admins', () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestUser(tx, 'Ada');
			const adas = await repository.add(ada.id, 'Ada’s note');

			expect(await readModel.listAllWithOwners()).toContainEqual({ ...adas, owner: ada.email });
		}));
});
