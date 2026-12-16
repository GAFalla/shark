import { command, form, query } from '$app/server';
import { authed } from '#lib/server/access.ts';
import { notes } from '#lib/server/notes/index.ts';
import { noteIdSchema, noteSchema } from './notes.schema.ts';

// Entry points for the notes page. Each one checks the input (the schema), says who may call it
// (the wrapper), calls a use case and refreshes what changed. The rules about whose notes are
// whose live in src/lib/server/notes/, not here.

export const getNotes = query(authed((actor) => notes.listWorkspaceNotes(actor)));

export const addNote = form(
	noteSchema,
	authed(async (actor, { text }) => {
		await notes.addNote(actor, { text });
		void getNotes().refresh();
	})
);

export const removeNote = form(
	noteIdSchema,
	authed(async (actor, { id }) => {
		await notes.deleteNote(actor, { id });
		void getNotes().refresh();
	})
);

// A command, not a form: it is the "Undo" button in the toast that says the note was deleted.
export const restoreNote = command(
	noteIdSchema,
	authed(async (actor, { id }) => {
		await notes.restoreNote(actor, { id });
		void getNotes().refresh();
	})
);
