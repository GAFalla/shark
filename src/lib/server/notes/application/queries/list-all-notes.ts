import type { StaffActor } from '#lib/server/shared/actor.ts';
import { readPage, type PageInput } from '#lib/server/shared/paging.ts';
import { noteId } from '../../domain/note.ts';
import type { NoteReadModel } from '../ports/note-read-model.ts';

/**
 * A page of every workspace's notes, newest first, for staff. It takes a `StaffActor` it does not
 * otherwise use: that is what makes calling it without a staff check a type error.
 */
export function makeListAllNotes({
	noteReadModel
}: {
	noteReadModel: Pick<NoteReadModel, 'pageAllWithOwners'>;
}) {
	return async (_staff: StaffActor, input: PageInput = {}) => {
		const { rows, newer, older } = await readPage(input, {
			read: noteId,
			load: (page) => noteReadModel.pageAllWithOwners(page),
			write: (note) => note.id
		});
		return { notes: rows, newer, older };
	};
}
