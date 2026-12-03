import { expect, test, vi } from 'vitest';
import type { Actor } from '#lib/server/shared/actor.ts';
import { makeAddNote } from './add-note.ts';

const ada: Actor = { id: 'ada', name: 'Ada', email: 'ada@example.com' };

test('a new note belongs to the actor', async () => {
	const add = vi.fn((_owner: string, text: string) => Promise.resolve({ id: 'note-1', text }));
	expect(await makeAddNote({ noteRepository: { add } })(ada, 'Hello')).toEqual({
		id: 'note-1',
		text: 'Hello'
	});
	expect(add).toHaveBeenCalledWith('ada', 'Hello');
});
