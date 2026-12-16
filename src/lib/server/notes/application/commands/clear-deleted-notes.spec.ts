import { expect, test, vi } from 'vitest';
import { makeClearDeletedNotes } from './clear-deleted-notes.ts';

test('clears out the notes deleted more than an hour ago', async () => {
	const deleteSetAside = vi.fn(() => Promise.resolve());
	const now = () => new Date('2026-12-16T12:00:00Z');
	await makeClearDeletedNotes({ noteRepository: { deleteSetAside }, now })();
	expect(deleteSetAside).toHaveBeenCalledWith(new Date('2026-12-16T11:00:00Z'));
});
