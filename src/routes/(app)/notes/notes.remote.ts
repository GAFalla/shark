import { form, query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import * as notes from '#lib/server/notes/index.ts';
import { noteIdSchema, noteSchema } from './notes.schema.ts';

// Entry points for the notes page. Each one checks the input (the schema), says who may call it
// (the wrapper), calls a use case and refreshes what changed. The rules about whose notes are
// whose live in src/lib/server/notes/, not here.

export const getNotes = query(authed((user) => notes.listMyNotes(user)));

export const addNote = form(
	noteSchema,
	authed(async (user, { text }) => {
		await notes.addNote(user, text);
		void getNotes().refresh();
	})
);

export const removeNote = form(
	noteIdSchema,
	authed(async (user, { id }) => {
		await notes.deleteNote(user, id);
		void getNotes().refresh();
	})
);
