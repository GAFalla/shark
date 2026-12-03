import { describe, expect, test, vi } from 'vitest';
import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { makeDeleteNote } from './delete-note.ts';

// Use cases are tested with a fake repository: no database, so these run in milliseconds.

const ada: Actor = { id: 'ada' as UserId, name: 'Ada', email: 'ada@example.com', roles: [] };
const id = '01a23c2d-109a-74fb-bfeb-512607203180';

describe('deleting a note', () => {
	test("deletes only from the actor's own notes", async () => {
		const deleteOwnedBy = vi.fn(() => Promise.resolve(true));
		await makeDeleteNote({ noteRepository: { deleteOwnedBy } })(ada, { id });
		expect(deleteOwnedBy).toHaveBeenCalledWith('ada', id);
	});

	test('reports a note that is missing or not theirs as not found', async () => {
		const deleteNote = makeDeleteNote({
			noteRepository: { deleteOwnedBy: () => Promise.resolve(false) }
		});
		await expect(deleteNote(ada, { id })).rejects.toBeInstanceOf(NotFoundError);
	});
});
