import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { noteId } from '../../domain/note.ts';
import { canUndoDeletingNote } from '../../domain/note-policy.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** Undoes deleting a note: puts back one the actor wrote and has just deleted. */
export function makeRestoreNote({
	noteRepository
}: {
	noteRepository: Pick<NoteRepository, 'getSetAside' | 'restore'>;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const note = await noteRepository.getSetAside(actor.workspace.id, noteId(input.id));
		// Nobody else can see a deleted note, so to them it does not exist.
		if (!note || !canUndoDeletingNote(actor, note)) throw new NotFoundError('Note');
		await noteRepository.restore(actor.workspace.id, note.id);
	};
}
