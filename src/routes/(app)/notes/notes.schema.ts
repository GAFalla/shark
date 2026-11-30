import * as v from 'valibot';

// Shared by the server handlers in notes.remote.ts and the form's client-side checks.

export const noteSchema = v.object({
	text: v.pipe(
		v.string(),
		v.trim(),
		v.nonEmpty('Write something first.'),
		v.maxLength(200, 'Keep it under 200 characters.')
	)
});

export const noteIdSchema = v.object({ id: v.pipe(v.string(), v.uuid()) });
