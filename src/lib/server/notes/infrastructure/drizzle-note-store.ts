import { and, desc, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note, user } from '#lib/server/db/schema.ts';
import type { NoteStore } from '../application/ports.ts';

/** The note store on Postgres. Ownership is checked inside each query, not after it. */
export function makeDrizzleNoteStore(db: Database): NoteStore {
	const columns = { id: note.id, text: note.text };

	return {
		listOwnedBy: (ownerId) =>
			db.select(columns).from(note).where(eq(note.ownerId, ownerId)).orderBy(desc(note.createdAt)),

		listAllWithOwners: () =>
			db
				.select({ ...columns, owner: user.email })
				.from(note)
				.innerJoin(user, eq(note.ownerId, user.id))
				.orderBy(desc(note.createdAt)),

		add: async (ownerId, text) => {
			const [added] = await db.insert(note).values({ ownerId, text }).returning(columns);
			if (!added) throw new Error('The insert returned no row');
			return added;
		},

		deleteOwnedBy: async (ownerId, id) => {
			const deleted = await db
				.delete(note)
				.where(and(eq(note.id, id), eq(note.ownerId, ownerId)))
				.returning({ id: note.id });
			return deleted.length > 0;
		}
	};
}
