import { describe, expect, test } from 'vitest';
import { readPage, type PageInput, type PageRequest } from './paging.ts';

/** Pages of two through `list`, newest first, as a read model would read it. */
function pagesOf(list: number[]) {
	const load = ({ limit, before, after }: PageRequest<number>) => {
		const beyond = list.filter((row) => (before ? row < before : after ? row > after : true));
		const rows = after ? beyond.slice(-limit) : beyond.slice(0, limit);
		return Promise.resolve({ rows, more: beyond.length > limit });
	};
	return (input: PageInput = {}) =>
		readPage(input, { read: Number, write: String, load, limit: 2 });
}

describe('a list a page at a time', () => {
	test('goes back to the oldest and forward again', async () => {
		const page = pagesOf([5, 4, 3, 2, 1]);
		expect(await page()).toEqual({ rows: [5, 4], newer: null, older: '4' });
		expect(await page({ before: '4' })).toEqual({ rows: [3, 2], newer: '3', older: '2' });
		expect(await page({ before: '2' })).toEqual({ rows: [1], newer: '1', older: null });
		expect(await page({ after: '1' })).toEqual({ rows: [3, 2], newer: '3', older: '2' });
		expect(await page({ after: '3' })).toEqual({ rows: [5, 4], newer: null, older: '4' });
	});

	test('has no other pages when it fits on one', async () => {
		expect(await pagesOf([2, 1])()).toEqual({ rows: [2, 1], newer: null, older: null });
		expect(await pagesOf([])()).toEqual({ rows: [], newer: null, older: null });
	});

	test('shows the whole newest page when going newer reaches it', async () => {
		// Only 5 is newer than 4, but a page has two.
		expect(await pagesOf([5, 4, 3])({ after: '4' })).toEqual({
			rows: [5, 4],
			newer: null,
			older: '4'
		});
	});

	test('shows the newest page when everything on the one asked for has gone', async () => {
		expect(await pagesOf([5, 4])({ before: '4' })).toEqual({
			rows: [5, 4],
			newer: null,
			older: null
		});
	});
});
