import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** Deletes one of the actor's own notes. */
export function makeDeleteNote({
	noteRepository
}: {
	noteRepository: Pick<NoteRepository, 'deleteOwnedBy'>;
}) {
	return async (actor: Actor, id: string) => {
		const deleted = await noteRepository.deleteOwnedBy(actor.id, id);
		// Someone else's note and one that does not exist look the same.
		if (!deleted) throw new NotFoundError('Note');
	};
}
