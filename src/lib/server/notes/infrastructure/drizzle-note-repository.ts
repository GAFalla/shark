import { and, eq } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note } from '#lib/server/db/schema.ts';
import { inWorkspace } from '#lib/server/db/scope.ts';
import type { NoteRepository } from '../application/ports/note-repository.ts';

/**
 * The note repository on Postgres. Notes are always reached inside one workspace: each query
 * filters by it, and runs in `inWorkspace`, so the database refuses any other.
 */
export function makeDrizzleNoteRepository(db: Database): NoteRepository {
	return {
		add: (newNote) =>
			inWorkspace(db, newNote.workspaceId, async (tx) => {
				await tx.insert(note).values(newNote);
			}),

		getInWorkspace: (workspaceId, id) =>
			inWorkspace(db, workspaceId, async (tx) => {
				const [found] = await tx
					.select({
						id: note.id,
						workspaceId: note.workspaceId,
						authorId: note.authorId,
						text: note.text
					})
					.from(note)
					.where(and(eq(note.id, id), eq(note.workspaceId, workspaceId)));
				return found;
			}),

		delete: (workspaceId, id) =>
			inWorkspace(db, workspaceId, async (tx) => {
				await tx.delete(note).where(and(eq(note.id, id), eq(note.workspaceId, workspaceId)));
			})
	};
}
