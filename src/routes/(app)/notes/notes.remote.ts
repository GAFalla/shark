import { command, form, query, requested } from '$app/server';
import { pageSchema } from '#lib/paging.schema.ts';
import { authed } from '#lib/server/access.ts';
import { notes } from '#lib/server/notes/index.ts';
import { noteIdSchema, noteSchema } from './notes.schema.ts';

// Entry points for the notes page. Each one checks the input (the schema), says who may call it
// (the wrapper), calls a use case and refreshes what changed. The rules about whose notes are
// whose live in src/lib/server/notes/, not here.

export const getNotes = query(
	pageSchema,
	authed((actor, page) => notes.listWorkspaceNotes(actor, page))
);

/**
 * Brings the lists on screen up to date. Which page of notes that is, only the browser knows, so
 * it names them when it sends the change: `form.submit().updates(getNotes(place))`.
 */
const refreshNotes = () => requested(getNotes, 5).refreshAll();

export const addNote = form(
	noteSchema,
	authed(async (actor, { text }) => {
		await notes.addNote(actor, { text });
		await refreshNotes();
	})
);

export const removeNote = form(
	noteIdSchema,
	authed(async (actor, { id }) => {
		await notes.deleteNote(actor, { id });
		await refreshNotes();
	})
);

// A command, not a form: it is the "Undo" button in the toast that says the note was deleted.
export const restoreNote = command(
	noteIdSchema,
	authed(async (actor, { id }) => {
		await notes.restoreNote(actor, { id });
		await refreshNotes();
	})
);
