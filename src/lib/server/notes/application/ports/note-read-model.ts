import type { UserId } from '#lib/server/shared/ids.ts';
import type { Note } from '../../domain/note.ts';

// The read side: what queries need to show notes. It returns what a screen needs, which may be
// more than the domain type, such as the owner's email. It never changes anything.

/** A note with the email address of the user it belongs to, for the admin view. */
export type NoteWithOwner = Note & { readonly owner: string };

export type NoteReadModel = {
	/** The notes that belong to this user, newest first. */
	listOwnedBy(ownerId: UserId): Promise<Note[]>;
	/** Every user's notes, newest first. */
	listAllWithOwners(): Promise<NoteWithOwner[]>;
};
