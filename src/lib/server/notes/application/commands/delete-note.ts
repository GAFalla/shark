import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { noteId } from '../../domain/note.ts';
import { canDeleteNote } from '../../domain/note-policy.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** Deletes a note in the actor's workspace, if the policy lets them. */
export function makeDeleteNote({
	noteRepository
}: {
	noteRepository: Pick<NoteRepository, 'getInWorkspace' | 'delete'>;
}) {
	return async (actor: Actor, input: { id: string }) => {
		// A note in another workspace and one that does not exist look the same.
		const note = await noteRepository.getInWorkspace(actor.workspace.id, noteId(input.id));
		if (!note) throw new NotFoundError('Note');
		// Everyone in the workspace can see the note, so saying no reveals nothing.
		if (!canDeleteNote(actor, note)) throw new ForbiddenError('Not allowed to delete this note');
		await noteRepository.delete(actor.workspace.id, note.id);
	};
}
