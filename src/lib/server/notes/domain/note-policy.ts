import type { Actor } from '#lib/server/shared/actor.ts';
import { can } from '#lib/server/shared/permissions.ts';
import type { Note } from './note.ts';

// Who may do what to a note, beyond what their role allows in general. Use cases ask these
// before changing anything, and queries use them to tell the screen what to offer.

/**
 * A note may be deleted by its author, if their role lets people delete their own notes, and by
 * anyone whose role lets them delete any note. Only within the note's workspace.
 */
export function canDeleteNote(actor: Actor, note: Pick<Note, 'workspaceId' | 'authorId'>) {
	if (note.workspaceId !== actor.workspace.id) return false;
	if (can(actor, 'note', 'deleteAny')) return true;
	return note.authorId === actor.id && can(actor, 'note', 'deleteOwn');
}

/**
 * Whether the actor can undo deleting the note. Only its author can, so it is kept for a while
 * after they delete it. Deleted by anyone else, such as an admin, it is gone at once: kept, its
 * author could bring back what was taken down.
 */
export function canUndoDeletingNote(actor: Actor, note: Pick<Note, 'workspaceId' | 'authorId'>) {
	return note.authorId === actor.id && canDeleteNote(actor, note);
}
