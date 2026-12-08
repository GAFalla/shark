import { describe, expect, test, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { testActor, workspaceA } from '#lib/server/shared/testing.ts';
import type { Note } from '../../domain/note.ts';
import { makeDeleteNote } from './delete-note.ts';

// Use cases are tested with a fake repository: no database, so these run in milliseconds.

const ada = testActor('Ada');
const adasNote = {
	id: '01a23c2d-109a-74fb-bfeb-512607203180',
	workspaceId: workspaceA,
	authorId: ada.id,
	text: 'Hello'
} as Note;

function repositoryWith(note?: Note) {
	return {
		getInWorkspace: vi.fn(() => Promise.resolve(note)),
		delete: vi.fn(() => Promise.resolve())
	};
}

describe('deleting a note', () => {
	test('its author may', async () => {
		const noteRepository = repositoryWith(adasNote);
		await makeDeleteNote({ noteRepository })(ada, { id: adasNote.id });
		expect(noteRepository.getInWorkspace).toHaveBeenCalledWith(workspaceA, adasNote.id);
		expect(noteRepository.delete).toHaveBeenCalledWith(workspaceA, adasNote.id);
	});

	test('another member may not', async () => {
		const noteRepository = repositoryWith(adasNote);
		await expect(
			makeDeleteNote({ noteRepository })(testActor('Bob'), { id: adasNote.id })
		).rejects.toBeInstanceOf(ForbiddenError);
		expect(noteRepository.delete).not.toHaveBeenCalled();
	});

	test('a note that is missing or in another workspace is not found', async () => {
		const noteRepository = repositoryWith(undefined);
		await expect(
			makeDeleteNote({ noteRepository })(ada, { id: adasNote.id })
		).rejects.toBeInstanceOf(NotFoundError);
	});
});
