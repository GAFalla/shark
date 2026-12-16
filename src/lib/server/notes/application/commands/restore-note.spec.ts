import { describe, expect, test, vi } from 'vitest';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { testActor, workspaceA } from '#lib/server/shared/testing.ts';
import type { Note } from '../../domain/note.ts';
import { makeRestoreNote } from './restore-note.ts';

const ada = testActor('Ada');
const adasNote = {
	id: '01a23c2d-109a-74fb-bfeb-512607203180',
	workspaceId: workspaceA,
	authorId: ada.id,
	text: 'Hello'
} as Note;

function repositoryWith(note?: Note) {
	return {
		getSetAside: vi.fn(() => Promise.resolve(note)),
		restore: vi.fn(() => Promise.resolve())
	};
}

describe('undoing deleting a note', () => {
	test('puts back one the actor wrote', async () => {
		const noteRepository = repositoryWith(adasNote);
		await makeRestoreNote({ noteRepository })(ada, { id: adasNote.id });
		expect(noteRepository.getSetAside).toHaveBeenCalledWith(workspaceA, adasNote.id);
		expect(noteRepository.restore).toHaveBeenCalledWith(workspaceA, adasNote.id);
	});

	test("does not find someone else's, even for an owner", async () => {
		const noteRepository = repositoryWith(adasNote);
		await expect(
			makeRestoreNote({ noteRepository })(testActor('Olu', 'owner'), { id: adasNote.id })
		).rejects.toBeInstanceOf(NotFoundError);
		expect(noteRepository.restore).not.toHaveBeenCalled();
	});

	test('does not find one that was never deleted, or is gone for good', async () => {
		const noteRepository = repositoryWith(undefined);
		await expect(
			makeRestoreNote({ noteRepository })(ada, { id: adasNote.id })
		).rejects.toBeInstanceOf(NotFoundError);
	});
});
