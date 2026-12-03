import type { Actor } from '#lib/server/shared/actor.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { demand } from '#lib/server/shared/permissions.ts';
import { noteId, noteText, type Note } from '../../domain/note.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** Adds a note to the actor's workspace, written by the actor. */
export function makeAddNote({
	noteRepository,
	newId
}: {
	noteRepository: Pick<NoteRepository, 'add'>;
	newId: IdGenerator;
}) {
	return async (actor: Actor, input: { text: string }): Promise<Note> => {
		demand(actor, 'note', 'create');
		const note: Note = {
			id: noteId(newId()),
			workspaceId: actor.workspace.id,
			authorId: actor.id,
			text: noteText(input.text)
		};
		await noteRepository.add(note);
		return note;
	};
}
