import type { Actor } from '#lib/server/shared/actor.ts';
import { readPage, type PageInput } from '#lib/server/shared/paging.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import { noteId } from '../../domain/note.ts';
import { canDeleteNote } from '../../domain/note-policy.ts';
import type { NoteReadModel } from '../ports/note-read-model.ts';

/**
 * A page of the notes in the actor's workspace, newest first, each saying who wrote it and whether the
 * actor may delete it, so the screen offers only what will work.
 */
export function makeListWorkspaceNotes({
	noteReadModel
}: {
	noteReadModel: Pick<NoteReadModel, 'pageInWorkspace'>;
}) {
	return async (actor: Actor, input: PageInput = {}) => {
		demand(actor, 'note', 'read');
		const { rows, newer, older } = await readPage(input, {
			read: noteId,
			load: (page) => noteReadModel.pageInWorkspace(actor.workspace.id, page),
			write: (note) => note.id
		});
		return {
			notes: rows.map((note) => ({
				id: note.id,
				text: note.text,
				author: note.authorName,
				mine: note.authorId === actor.id,
				canDelete: canDeleteNote(actor, note)
			})),
			newer,
			older
		};
	};
}
