import { afterEach, describe, expect, test, vi } from 'vitest';
import { newErrorReference } from '#lib/error-reference.ts';
import { log } from '#lib/server/log.ts';
import { reportUnexpectedError } from './unexpected-error.ts';
import { m } from '#lib/paraglide/messages.js';

afterEach(() => vi.restoreAllMocks());

describe('an unexpected error', () => {
	test('is logged with a reference, and the visitor is told only the reference', () => {
		const logged = vi.spyOn(log, 'error');
		const caught = new Error('relation "notes" does not exist');

		const shown = reportUnexpectedError(caught);

		expect(shown).toMatchObject({
			status: 500,
			message: m.error_unexpected()
		});
		expect(shown.reference).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}$/);
		expect(shown.message).not.toContain('notes');
		expect(logged).toHaveBeenCalledWith('Unexpected error', {
			err: caught,
			reference: shown.reference
		});
	});
});

describe('an error reference', () => {
	test('is short, and has no letters that are easy to misread', () => {
		for (let i = 0; i < 200; i++) {
			expect(newErrorReference()).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
		}
	});

	test('differs each time', () => {
		const references = new Set(Array.from({ length: 1000 }, newErrorReference));
		expect(references.size).toBe(1000);
	});
});
