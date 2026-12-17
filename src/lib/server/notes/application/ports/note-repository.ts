import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Note, NoteId } from '../../domain/note.ts';

// The write side: what commands need to change notes, and to read what they decide on.
// infrastructure/ implements it; tests pass a fake. Each command asks only for the methods it
// calls, with Pick<NoteRepository, …>.

export type NoteRepository = {
	/** Saves a new note. */
	add(note: Note): Promise<void>;
	/** The note with this id, if it is in this workspace and not deleted. */
	getInWorkspace(workspaceId: WorkspaceId, id: NoteId): Promise<Note | undefined>;
	/** The note with this id, if it is in this workspace and was deleted with `setAside`. */
	getSetAside(workspaceId: WorkspaceId, id: NoteId): Promise<Note | undefined>;
	/** Deletes the note, if it is in this workspace, but keeps it for `restore`. */
	setAside(workspaceId: WorkspaceId, id: NoteId, at: Date): Promise<void>;
	/** Puts back a note that was set aside, where it was in the list. */
	restore(workspaceId: WorkspaceId, id: NoteId): Promise<void>;
	/** Deletes the note for good, if it is in this workspace. */
	delete(workspaceId: WorkspaceId, id: NoteId): Promise<void>;
	/** Deletes for good every note set aside before `before`, in every workspace. */
	deleteSetAside(before: Date): Promise<void>;
};
