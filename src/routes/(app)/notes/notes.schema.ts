import * as v from 'valibot';
import { m } from '#lib/paraglide/messages.js';

// Shared by the server handlers in notes.remote.ts and the form's client-side checks.

export const noteSchema = v.object({
	text: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty(() => m.notes_text_required()),
		v.maxLength(200, () => m.notes_text_too_long())
	)
});

export const noteIdSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });
