import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Note } from '../../domain/note.ts';

// The read side: what queries need to show notes. It returns what a screen needs, which may be
// more than the domain type, such as the author's name. It never changes anything.

/** A note in a workspace list, with who wrote it. */
export type NoteInList = Note & { readonly authorName: string };

export type NoteReadModel = {
	/** The workspace's notes, newest first. */
	listInWorkspace(workspaceId: WorkspaceId): Promise<NoteInList[]>;
};
