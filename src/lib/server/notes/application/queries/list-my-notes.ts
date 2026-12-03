import type { Actor } from '#lib/server/shared/actor.ts';
import type { NoteReadModel } from '../ports/note-read-model.ts';

/** The actor's own notes, newest first. Nobody else's. */
export function makeListMyNotes({
	noteReadModel
}: {
	noteReadModel: Pick<NoteReadModel, 'listOwnedBy'>;
}) {
	return (actor: Actor) => noteReadModel.listOwnedBy(actor.id);
}
