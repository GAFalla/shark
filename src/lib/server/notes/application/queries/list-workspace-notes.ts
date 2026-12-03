import type { Actor } from '#lib/server/shared/actor.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import { canDeleteNote } from '../../domain/note-policy.ts';
import type { NoteReadModel } from '../ports/note-read-model.ts';

/**
 * The notes in the actor's workspace, newest first, each saying who wrote it and whether the
 * actor may delete it, so the screen offers only what will work.
 */
export function makeListWorkspaceNotes({
	noteReadModel
}: {
	noteReadModel: Pick<NoteReadModel, 'listInWorkspace'>;
}) {
	return async (actor: Actor) => {
		demand(actor, 'note', 'read');
		const notes = await noteReadModel.listInWorkspace(actor.workspace.id);
		return notes.map((note) => ({
			id: note.id,
			text: note.text,
			author: note.authorName,
			mine: note.authorId === actor.id,
			canDelete: canDeleteNote(actor, note)
		}));
	};
}
