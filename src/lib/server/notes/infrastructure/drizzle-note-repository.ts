import { and, eq, isNotNull, isNull, lt, type SQL } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note } from '#lib/server/db/schema.ts';
import { acrossWorkspaces, inWorkspace } from '#lib/server/db/scope.ts';
import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { NoteRepository } from '../application/ports/note-repository.ts';
import type { NoteId } from '../domain/note.ts';

/**
 * The note repository on Postgres. Notes are always reached inside one workspace: each query
 * filters by it, and runs in `inWorkspace`, so the database refuses any other.
 */
export function makeDrizzleNoteRepository(db: Database): NoteRepository {
	const isNote = (workspaceId: WorkspaceId, id: NoteId) =>
		and(eq(note.id, id), eq(note.workspaceId, workspaceId));

	const find = (workspaceId: WorkspaceId, id: NoteId, state: SQL) =>
		inWorkspace(db, workspaceId, async (tx) => {
			const [found] = await tx
				.select({
					id: note.id,
					workspaceId: note.workspaceId,
					authorId: note.authorId,
					text: note.text
				})
				.from(note)
				.where(and(isNote(workspaceId, id), state));
			return found;
		});

	return {
		add: (newNote) =>
			inWorkspace(db, newNote.workspaceId, async (tx) => {
				await tx.insert(note).values(newNote);
			}),

		getInWorkspace: (workspaceId, id) => find(workspaceId, id, isNull(note.deletedAt)),

		getSetAside: (workspaceId, id) => find(workspaceId, id, isNotNull(note.deletedAt)),

		setAside: (workspaceId, id, at) =>
			inWorkspace(db, workspaceId, async (tx) => {
				await tx.update(note).set({ deletedAt: at }).where(isNote(workspaceId, id));
			}),

		restore: (workspaceId, id) =>
			inWorkspace(db, workspaceId, async (tx) => {
				await tx.update(note).set({ deletedAt: null }).where(isNote(workspaceId, id));
			}),

		delete: (workspaceId, id) =>
			inWorkspace(db, workspaceId, async (tx) => {
				await tx.delete(note).where(isNote(workspaceId, id));
			}),

		// Clearing out is about no one workspace, and nobody asked for it: the server does it.
		deleteSetAside: (before) =>
			acrossWorkspaces(db, async (tx) => {
				await tx.delete(note).where(lt(note.deletedAt, before));
			})
	};
}
