import { describe, expect, test } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { auditEntryId, readCursor, writeCursor } from './audit-entry.ts';

describe('a place in the audit log', () => {
	test('is read back as it was written', () => {
		const entry = {
			occurredAt: new Date('2026-12-04T11:51:00.123Z'),
			id: auditEntryId('01a23c2d-0000-7000-8000-000000000001')
		};
		expect(readCursor(writeCursor(entry))).toEqual(entry);
	});

	test('must be a time and an id', () => {
		for (const value of ['', 'yesterday', '2026-12-04T11:51:00.000Z', 'nonsense_01a23c2d']) {
			expect(() => readCursor(value)).toThrow(ValidationError);
		}
	});
});
