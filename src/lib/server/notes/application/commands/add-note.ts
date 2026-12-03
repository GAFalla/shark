import type { Actor } from '#lib/server/shared/actor.ts';
import type { IdGenerator } from '#lib/server/shared/ids.ts';
import { noteId, noteText, type Note } from '../../domain/note.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** Adds a note that belongs to the actor. */
export function makeAddNote({
	noteRepository,
	newId
}: {
	noteRepository: Pick<NoteRepository, 'add'>;
	newId: IdGenerator;
}) {
	return async (actor: Actor, input: { text: string }): Promise<Note> => {
		const note = { id: noteId(newId()), text: noteText(input.text) };
		await noteRepository.add(actor.id, note);
		return note;
	};
}
