import { error } from '@sveltejs/kit';
import { describe, expect, it } from 'vitest';
import { m } from '#lib/paraglide/messages.js';
import { failureDetails } from './toast-failure.ts';

/** What `error(…)` throws: the same `HttpError` a failed remote function throws in the browser. */
function thrown(make: () => never): unknown {
	try {
		make();
	} catch (caught) {
		return caught;
	}
}

describe('failureDetails', () => {
	it('shows the reference of an unexpected error, and keeps the toast until it is closed', () => {
		const caught = thrown(() => error(500, m.error_unexpected(), { reference: 'K7Q2-M9XD' }));
		expect(failureDetails(caught)).toEqual({
			description: m.error_reference({ reference: 'K7Q2-M9XD' }),
			lasting: true
		});
	});

	it('shows the reason the server gave for refusing', () => {
		expect(failureDetails(thrown(() => error(403, m.error_no_access())))).toEqual({
			description: m.error_no_access(),
			lasting: false
		});
	});

	it('adds nothing for a server failure without a reference, whose text may not be the app’s', () => {
		expect(failureDetails(thrown(() => error(502, 'Bad Gateway')))).toEqual({ lasting: false });
	});

	it('adds nothing for an error that is not from the server, such as a lost connection', () => {
		expect(failureDetails(new TypeError('Failed to fetch'))).toEqual({ lasting: false });
	});
});
