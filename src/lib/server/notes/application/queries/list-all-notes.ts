import type { AdminActor } from '#lib/server/shared/actor.ts';
import type { NoteStore } from '../ports.ts';

/**
 * Every user's notes, for admins. It takes an `AdminActor` it does not otherwise use: that is
 * what makes calling it without an admin check a type error.
 */
export function makeListAllNotes({ notes }: { notes: Pick<NoteStore, 'listAllWithOwners'> }) {
	return (_admin: AdminActor) => notes.listAllWithOwners();
}
