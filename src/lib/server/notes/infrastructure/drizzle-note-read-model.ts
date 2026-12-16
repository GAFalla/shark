import { and, desc, eq, isNull } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { note, user } from '#lib/server/db/schema.ts';
import { acrossWorkspaces, inWorkspace } from '#lib/server/db/scope.ts';
import type { NoteReadModel } from '../application/ports/note-read-model.ts';

/**
 * The note read model on Postgres. Who may see which rows is decided inside each query, and the
 * database holds each to the workspace it names (src/lib/server/db/scope.ts).
 */
export function makeDrizzleNoteReadModel(db: Database): NoteReadModel {
	return {
		listInWorkspace: (workspaceId) =>
			inWorkspace(db, workspaceId, (tx) =>
				tx
					.select({
						id: note.id,
						workspaceId: note.workspaceId,
						authorId: note.authorId,
						text: note.text,
						authorName: user.name
					})
					.from(note)
					.innerJoin(user, eq(note.authorId, user.id))
					.where(and(eq(note.workspaceId, workspaceId), isNull(note.deletedAt)))
					.orderBy(desc(note.createdAt))
			),

		// For staff, who see every workspace's notes.
		listAllWithOwners: () =>
			acrossWorkspaces(db, (tx) =>
				tx
					.select({ id: note.id, text: note.text, owner: user.email })
					.from(note)
					.innerJoin(user, eq(note.authorId, user.id))
					.where(isNull(note.deletedAt))
					.orderBy(desc(note.createdAt))
			)
	};
}
