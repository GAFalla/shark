import * as v from 'valibot';
import { expect, test } from 'vitest';
import { noteSchema } from '../../../routes/(app)/notes/notes.schema.ts';
import { NOTE_TEXT_MAX_LENGTH } from './domain/note.ts';

// The form's schema repeats the domain's limit so it can explain it in the visitor's language.
// This keeps the two from drifting apart.

test("the form's schema allows exactly what the domain allows", () => {
	const accepts = (text: string) => v.safeParse(noteSchema, { text }).success;
	expect(accepts('a'.repeat(NOTE_TEXT_MAX_LENGTH))).toBe(true);
	expect(accepts('a'.repeat(NOTE_TEXT_MAX_LENGTH + 1))).toBe(false);
	expect(accepts('   ')).toBe(false);
});
