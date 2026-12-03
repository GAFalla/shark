import { expect, test, vi } from 'vitest';
import type { Actor } from '#lib/server/shared/actor.ts';
import { ValidationError } from '#lib/server/shared/errors.ts';
import type { UserId } from '#lib/server/shared/ids.ts';
import { makeAddNote } from './add-note.ts';

const ada: Actor = { id: 'ada' as UserId, name: 'Ada', email: 'ada@example.com', roles: [] };
const newId = () => '01a23c2d-109a-74fb-bfeb-512607203180';

test('a new note gets a new id and belongs to the actor', async () => {
	const add = vi.fn(() => Promise.resolve());
	const note = await makeAddNote({ noteRepository: { add }, newId })(ada, { text: ' Hello ' });

	expect(note).toEqual({ id: newId(), text: 'Hello' });
	expect(add).toHaveBeenCalledWith('ada', note);
});

test('an empty note is refused before anything is saved', async () => {
	const add = vi.fn(() => Promise.resolve());
	await expect(
		makeAddNote({ noteRepository: { add }, newId })(ada, { text: '  ' })
	).rejects.toBeInstanceOf(ValidationError);
	expect(add).not.toHaveBeenCalled();
});
