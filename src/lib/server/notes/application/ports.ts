import type { Note, NoteWithOwner } from '../domain/note.ts';

// What the notes use cases need from outside the application. infrastructure/ implements it
// with Drizzle; tests pass a fake. Each use case asks only for the methods it calls, with
// Pick<NoteStore, …>.

export type NoteStore = {
	/** The notes that belong to this user, newest first. */
	listOwnedBy(ownerId: string): Promise<Note[]>;
	/** Every user's notes, newest first. */
	listAllWithOwners(): Promise<NoteWithOwner[]>;
	/** Saves a new note for this user. */
	add(ownerId: string, text: string): Promise<Note>;
	/** Deletes the note only if it belongs to this user. Returns whether one was deleted. */
	deleteOwnedBy(ownerId: string, id: string): Promise<boolean>;
};
