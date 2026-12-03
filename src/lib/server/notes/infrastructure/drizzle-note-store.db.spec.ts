import { describe, expect, test } from 'vitest';
import { addTestUser, inRolledBackTransaction } from '#lib/server/db/testing.ts';
import { makeDrizzleNoteStore } from './drizzle-note-store.ts';

// The ownership rules are SQL, so they are tested against Postgres rather than a fake.

describe('the Drizzle note store', () => {
	test('lists only the notes that belong to the owner', () =>
		inRolledBackTransaction(async (tx) => {
			const notes = makeDrizzleNoteStore(tx);
			const ada = await addTestUser(tx, 'Ada');
			const bob = await addTestUser(tx, 'Bob');
			const adas = await notes.add(ada.id, 'Ada’s note');
			await notes.add(bob.id, 'Bob’s note');

			expect(await notes.listOwnedBy(ada.id)).toEqual([adas]);
		}));

	test("does not delete someone else's note", () =>
		inRolledBackTransaction(async (tx) => {
			const notes = makeDrizzleNoteStore(tx);
			const ada = await addTestUser(tx, 'Ada');
			const bob = await addTestUser(tx, 'Bob');
			const adas = await notes.add(ada.id, 'Ada’s note');

			expect(await notes.deleteOwnedBy(bob.id, adas.id)).toBe(false);
			expect(await notes.listOwnedBy(ada.id)).toEqual([adas]);

			expect(await notes.deleteOwnedBy(ada.id, adas.id)).toBe(true);
			expect(await notes.listOwnedBy(ada.id)).toEqual([]);
		}));

	test('lists every note with its owner for admins', () =>
		inRolledBackTransaction(async (tx) => {
			const notes = makeDrizzleNoteStore(tx);
			const ada = await addTestUser(tx, 'Ada');
			const adas = await notes.add(ada.id, 'Ada’s note');

			expect(await notes.listAllWithOwners()).toContainEqual({ ...adas, owner: ada.email });
		}));
});
