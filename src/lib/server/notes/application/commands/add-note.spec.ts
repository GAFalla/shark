import { expect, test, vi } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { testActor } from '#lib/server/shared/testing.ts';
import { makeAddNote } from './add-note.ts';

const ada = testActor('Ada');
const newId = () => '01a23c2d-109a-74fb-bfeb-512607203180';

test("a new note gets a new id and is the actor's, in their workspace", async () => {
	const add = vi.fn(() => Promise.resolve());
	const note = await makeAddNote({ noteRepository: { add }, newId })(ada, { text: ' Hello ' });

	expect(note).toEqual({
		id: newId(),
		workspaceId: ada.workspace.id,
		authorId: ada.id,
		text: 'Hello'
	});
	expect(add).toHaveBeenCalledWith(note);
});

test('an empty note is refused before anything is saved', async () => {
	const add = vi.fn(() => Promise.resolve());
	await expect(
		makeAddNote({ noteRepository: { add }, newId })(ada, { text: '  ' })
	).rejects.toBeInstanceOf(ValidationError);
	expect(add).not.toHaveBeenCalled();
});
