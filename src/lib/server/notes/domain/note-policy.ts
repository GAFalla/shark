import type { Actor } from '#lib/server/shared/actor.ts';
import type { Note } from './note.ts';

// Who may do what to a note. Use cases ask these before changing anything, and queries use
// them to tell the screen what to offer.

/** Whoever wrote a note may delete it, and so may the workspace's owners and admins. */
export function canDeleteNote(actor: Actor, note: Pick<Note, 'workspaceId' | 'authorId'>) {
	if (note.workspaceId !== actor.workspace.id) return false;
	return (
		note.authorId === actor.id ||
		actor.workspace.role === 'owner' ||
		actor.workspace.role === 'admin'
	);
}
