import type { AdminActor } from '#lib/server/shared/actor.ts';
import type { NoteReadModel } from '../ports/note-read-model.ts';

/**
 * Every user's notes, for admins. It takes an `AdminActor` it does not otherwise use: that is
 * what makes calling it without an admin check a type error.
 */
export function makeListAllNotes({
	noteReadModel
}: {
	noteReadModel: Pick<NoteReadModel, 'listAllWithOwners'>;
}) {
	return (_admin: AdminActor) => noteReadModel.listAllWithOwners();
}
