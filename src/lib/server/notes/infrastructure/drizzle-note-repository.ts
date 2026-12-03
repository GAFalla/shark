import { and, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note } from '#lib/server/db/schema.ts';
import type { NoteRepository } from '../application/ports/note-repository.ts';

/** The note repository on Postgres. Ownership is checked inside each query, not after it. */
export function makeDrizzleNoteRepository(db: Database): NoteRepository {
	return {
		add: async (ownerId, { id, text }) => {
			await db.insert(note).values({ id, ownerId, text });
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
