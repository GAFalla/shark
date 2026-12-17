import { and, eq, gt, isNull, lt } from 'drizzle-orm';
import type { Database } from '#lib/server/db/index.ts';
import { slicePage } from '#lib/server/db/paging.ts';
import { note, user } from '#lib/server/db/schema.ts';
import { acrossWorkspaces, inWorkspace } from '#lib/server/db/scope.ts';
import type { PageRequest } from '#lib/server/shared/paging.ts';
import type { NoteReadModel } from '../application/ports/note-read-model.ts';
import type { NoteId } from '../domain/note.ts';

/**
 * The note read model on Postgres. Who may see which rows is decided inside each query, and the
 * database holds each to the workspace it names (src/lib/server/db/scope.ts).
 */
export function makeDrizzleNoteReadModel(db: Database): NoteReadModel {
	// Ids are UUID v7, so their order is the order the notes were written in. A deleted note is
	// kept for a while, so that its author can undo it, and is never shown.
	const shown = ({ before, after }: PageRequest<NoteId>) =>
		and(isNull(note.deletedAt), before && lt(note.id, before), after && gt(note.id, after));

	return {
		pageInWorkspace: (workspaceId, page) =>
			inWorkspace(db, workspaceId, (tx) =>
				slicePage(page, (order, limit) =>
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
						.where(and(eq(note.workspaceId, workspaceId), shown(page)))
						.orderBy(order(note.id))
						.limit(limit)
				)
			),

		// For staff, who see every workspace's notes.
		pageAllWithOwners: (page) =>
			acrossWorkspaces(db, (tx) =>
				slicePage(page, (order, limit) =>
					tx
						.select({ id: note.id, text: note.text, owner: user.email })
						.from(note)
						.innerJoin(user, eq(note.authorId, user.id))
						.where(shown(page))
						.orderBy(order(note.id))
						.limit(limit)
				)
			)
	};
}
