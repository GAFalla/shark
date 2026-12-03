import { and, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note } from '#lib/server/db/schema.ts';
import type { NoteRepository } from '../application/ports/note-repository.ts';

/** The note repository on Postgres. Notes are always looked up inside one workspace. */
export function makeDrizzleNoteRepository(db: Database): NoteRepository {
	return {
		add: async (newNote) => {
			await db.insert(note).values(newNote);
		},

		getInWorkspace: async (workspaceId, id) => {
			const [found] = await db
				.select({
					id: note.id,
					workspaceId: note.workspaceId,
					authorId: note.authorId,
					text: note.text
				})
				.from(note)
				.where(and(eq(note.id, id), eq(note.workspaceId, workspaceId)));
			return found;
		},

		delete: async (id) => {
			await db.delete(note).where(eq(note.id, id));
		}
	};
}
