import { form, query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { createNote, deleteNote, listNotes } from '#lib/server/notes.ts';
import { noteIdSchema, noteSchema } from './notes.schema.ts';

// A worked example of private remote functions over rows that belong to a user. The ownership
// checks are in src/lib/server/notes.ts, not here.

export const getNotes = query(authed((user) => listNotes(user)));

export const addNote = form(
	noteSchema,
	authed(async (user, { text }) => {
		await createNote(user, text);
		void getNotes().refresh();
	})
);

export const removeNote = form(
	noteIdSchema,
	authed(async (user, { id }) => {
		await deleteNote(user, id);
		void getNotes().refresh();
	})
);
