import { describe, expect, test, vi } from 'vitest';
import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { makeDeleteNote } from './delete-note.ts';

// Use cases are tested with a fake store: no database, so these run in milliseconds.

const ada: Actor = { id: 'ada', name: 'Ada', email: 'ada@example.com' };

describe('deleting a note', () => {
	test("deletes only from the actor's own notes", async () => {
		const deleteOwnedBy = vi.fn(() => Promise.resolve(true));
		await makeDeleteNote({ notes: { deleteOwnedBy } })(ada, 'note-1');
		expect(deleteOwnedBy).toHaveBeenCalledWith('ada', 'note-1');
	});

	test('reports a note that is missing or not theirs as not found', async () => {
		const deleteNote = makeDeleteNote({ notes: { deleteOwnedBy: () => Promise.resolve(false) } });
		await expect(deleteNote(ada, 'note-1')).rejects.toBeInstanceOf(NotFoundError);
	});
});
