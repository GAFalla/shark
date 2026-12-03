import type { StaffActor } from '#lib/server/shared/actor.ts';
import type { NoteReadModel } from '../ports/note-read-model.ts';

/**
 * Every workspace's notes, for staff. It takes a `StaffActor` it does not otherwise use: that
 * is what makes calling it without a staff check a type error.
 */
export function makeListAllNotes({
	noteReadModel
}: {
	noteReadModel: Pick<NoteReadModel, 'listAllWithOwners'>;
}) {
	return (_staff: StaffActor) => noteReadModel.listAllWithOwners();
}
