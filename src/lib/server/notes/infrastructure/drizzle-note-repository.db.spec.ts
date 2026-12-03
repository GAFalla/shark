import { describe, expect, test } from 'vitest';
import { addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { makeDrizzleNoteReadModel } from './drizzle-note-read-model.ts';
import { makeDrizzleNoteRepository } from './drizzle-note-repository.ts';

// The ownership rules are SQL, so they are tested against Postgres rather than a fake.

describe('the Drizzle note repository', () => {
	test("does not delete someone else's note", () =>
		inRolledBackTransaction(async (tx) => {
			const repository = makeDrizzleNoteRepository(tx);
			const readModel = makeDrizzleNoteReadModel(tx);
			const ada = await addTestUser(tx, 'Ada');
			const bob = await addTestUser(tx, 'Bob');
			const adas = await repository.add(ada.id, 'Ada’s note');

			expect(await repository.deleteOwnedBy(bob.id, adas.id)).toBe(false);
			expect(await readModel.listOwnedBy(ada.id)).toEqual([adas]);

			expect(await repository.deleteOwnedBy(ada.id, adas.id)).toBe(true);
			expect(await readModel.listOwnedBy(ada.id)).toEqual([]);
		}));
});
