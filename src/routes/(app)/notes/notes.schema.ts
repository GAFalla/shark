import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in notes.remote.ts and the form's client-side checks.

/** The longest a note may be (`noteText` in src/lib/server/notes/). */
const NOTE_TEXT_MAX_LENGTH = 200;

export const noteSchema = v.object({
	text: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.notes_text_required()),
		v.maxLength(NOTE_TEXT_MAX_LENGTH, () => m.notes_text_too_long({ max: NOTE_TEXT_MAX_LENGTH }))
	)
});

export const noteIdSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });
