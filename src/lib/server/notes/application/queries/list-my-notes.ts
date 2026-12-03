import type { Actor } from '#lib/server/shared/actor.ts';
import type { NoteStore } from '../ports.ts';

/** The actor's own notes, newest first. Nobody else's. */
export function makeListMyNotes({ notes }: { notes: Pick<NoteStore, 'listOwnedBy'> }) {
	return (actor: Actor) => notes.listOwnedBy(actor.id);
}
