import type { Actor } from '#lib/server/shared/actor.ts';
import type { NoteRepository } from '../ports/note-repository.ts';

/** Adds a note that belongs to the actor. The entry point has already checked the text. */
export function makeAddNote({ noteRepository }: { noteRepository: Pick<NoteRepository, 'add'> }) {
	return (actor: Actor, text: string) => noteRepository.add(actor.id, text);
}
