import { desc, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note, user } from '#lib/server/db/schema.ts';
import type { NoteReadModel } from '../application/ports/note-read-model.ts';

/** The note read model on Postgres. Who may see which rows is decided inside each query. */
export function makeDrizzleNoteReadModel(db: Database): NoteReadModel {
	return {
		listInWorkspace: (workspaceId) =>
			db
				.select({
					id: note.id,
					workspaceId: note.workspaceId,
					authorId: note.authorId,
					text: note.text,
					authorName: user.name
				})
				.from(note)
				.innerJoin(user, eq(note.authorId, user.id))
				.where(eq(note.workspaceId, workspaceId))
				.orderBy(desc(note.createdAt)),

		listAllWithOwners: () =>
			db
				.select({ id: note.id, text: note.text, owner: user.email })
				.from(note)
				.innerJoin(user, eq(note.authorId, user.id))
				.orderBy(desc(note.createdAt))
	};
}
