import type { Actor } from '#lib/server/shared/actor.ts';
import type { NoteStore } from '../ports.ts';

/** Adds a note that belongs to the actor. The entry point has already checked the text. */
export function makeAddNote({ notes }: { notes: Pick<NoteStore, 'add'> }) {
	return (actor: Actor, text: string) => notes.add(actor.id, text);
}
