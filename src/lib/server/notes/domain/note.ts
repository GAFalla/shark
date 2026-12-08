import type { Brand } from '#lib/server/shared/brand.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { isUuid, type UserId, type WorkspaceId } from '#lib/server/shared/ids.ts';

// The notes feature is the worked example of the architecture: see "Architecture" in AGENTS.md.
// Copy its shape for a new feature (`pnpm make:feature`), then delete it.

export type NoteId = Brand<string, 'NoteId'>;

/** Note text that keeps the rules below: trimmed, not empty, not too long. */
export type NoteText = Brand<string, 'NoteText'>;

/** A short note in a workspace. Everyone in the workspace can read it. */
export type Note = {
	readonly id: NoteId;
	readonly workspaceId: WorkspaceId;
	readonly authorId: UserId;
	readonly text: NoteText;
};

/**
 * The longest a note may be. The form's schema (src/routes/(app)/notes/notes.schema.ts) repeats
 * it to give a friendly message; src/validation-rules.db.spec.ts fails if the two disagree.
 */
export const NOTE_TEXT_MAX_LENGTH = 200;

/** Checks that a value is a note id. */
export function noteId(value: string): NoteId {
	if (!isUuid(value)) throw new ValidationError('A note id must be a UUID');
	return value as NoteId;
}

/** Checks note text against the rules, and trims it. */
export function noteText(value: string): NoteText {
	const text = value.trim();
	if (!text) throw new ValidationError('A note cannot be empty');
	if (text.length > NOTE_TEXT_MAX_LENGTH) {
		throw new ValidationError(`A note cannot be longer than ${NOTE_TEXT_MAX_LENGTH} characters`);
	}
	return text as NoteText;
}
