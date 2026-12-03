import { desc, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note, user } from '#lib/server/db/schema.ts';
import type { NoteReadModel } from '../application/ports/note-read-model.ts';

/** The note read model on Postgres. Who may see which rows is decided inside each query. */
export function makeDrizzleNoteReadModel(db: Database): NoteReadModel {
	const columns = { id: note.id, text: note.text };

	return {
		listOwnedBy: (ownerId) =>
			db.select(columns).from(note).where(eq(note.ownerId, ownerId)).orderBy(desc(note.createdAt)),

		listAllWithOwners: () =>
			db
				.select({ ...columns, owner: user.email })
				.from(note)
				.innerJoin(user, eq(note.ownerId, user.id))
				.orderBy(desc(note.createdAt))
	};
}
