import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { noteId } from '../../domain/note.ts';
import { canDeleteNote, canUndoDeletingNote } from '../../domain/note-policy.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/**
 * Deletes a note in the actor's workspace, if the policy lets them. Their own is kept for a
 * while, so that `restoreNote` can undo it; anyone else's is gone at once.
 */
export function makeDeleteNote({
	noteRepository,
	now
}: {
	noteRepository: Pick<NoteRepository, 'getInWorkspace' | 'setAside' | 'delete'>;
	now: Clock;
}) {
	return async (actor: Actor, input: { id: string }) => {
		// A note in another workspace and one that does not exist look the same.
		const note = await noteRepository.getInWorkspace(actor.workspace.id, noteId(input.id));
		if (!note) throw new NotFoundError('Note');
		// Everyone in the workspace can see the note, so saying no reveals nothing.
		if (!canDeleteNote(actor, note)) throw new ForbiddenError('Not allowed to delete this note');
		if (canUndoDeletingNote(actor, note)) {
			await noteRepository.setAside(actor.workspace.id, note.id, now());
		} else {
			await noteRepository.delete(actor.workspace.id, note.id);
		}
	};
}
