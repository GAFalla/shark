import type { Note } from '../../domain/note.ts';

// The write side: what commands need to change notes, and to read what they decide on.
// infrastructure/ implements it; tests pass a fake. Each command asks only for the methods it
// calls, with Pick<NoteRepository, …>.

export type NoteRepository = {
	/** Saves a new note for this user. */
	add(ownerId: string, text: string): Promise<Note>;
	/** Deletes the note only if it belongs to this user. Returns whether one was deleted. */
	deleteOwnedBy(ownerId: string, id: string): Promise<boolean>;
};
