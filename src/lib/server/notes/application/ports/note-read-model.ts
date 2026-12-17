import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { PageRequest, PageSlice } from '#lib/server/shared/paging.ts';
import type { Note, NoteId } from '../../domain/note.ts';

// The read side: what queries need to show notes. It returns what a screen needs, which may be
// more than the domain type, such as the author's name. It never changes anything.

/** A note in a workspace list, with who wrote it. */
export type NoteInList = Note & { readonly authorName: string };

/** A note with the email address of whoever wrote it, for the staff view. */
export type NoteWithOwner = Pick<Note, 'id' | 'text'> & { readonly owner: string };

export type NoteReadModel = {
	/** A page of the workspace's notes, newest first. */
	pageInWorkspace(
		workspaceId: WorkspaceId,
		page: PageRequest<NoteId>
	): Promise<PageSlice<NoteInList>>;
	/** A page of every workspace's notes, newest first. */
	pageAllWithOwners(page: PageRequest<NoteId>): Promise<PageSlice<NoteWithOwner>>;
};
