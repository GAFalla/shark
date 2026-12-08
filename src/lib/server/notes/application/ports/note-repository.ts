import type { WorkspaceId } from '#lib/server/shared/ids.ts';
import type { Note, NoteId } from '../../domain/note.ts';

// The write side: what commands need to change notes, and to read what they decide on.
// infrastructure/ implements it; tests pass a fake. Each command asks only for the methods it
// calls, with Pick<NoteRepository, …>.

export type NoteRepository = {
	/** Saves a new note. */
	add(note: Note): Promise<void>;
	/** The note with this id, if it is in this workspace. */
	getInWorkspace(workspaceId: WorkspaceId, id: NoteId): Promise<Note | undefined>;
	/** Deletes the note, if it is in this workspace. The command has already decided that it may. */
	delete(workspaceId: WorkspaceId, id: NoteId): Promise<void>;
};
