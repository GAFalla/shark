import { describe, expect, test } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { BAN_REASON_MAX_LENGTH, banReason } from './user.ts';

describe("a ban's reason", () => {
	test('is trimmed', () => {
		expect(banReason('  Sent spam  ')).toBe('Sent spam');
	});

	test('cannot be empty', () => {
		expect(() => banReason('')).toThrow(ValidationError);
		expect(() => banReason('   ')).toThrow(ValidationError);
	});

	test(`may be up to ${BAN_REASON_MAX_LENGTH} characters`, () => {
		expect(banReason('x'.repeat(BAN_REASON_MAX_LENGTH))).toHaveLength(BAN_REASON_MAX_LENGTH);
		expect(() => banReason('x'.repeat(BAN_REASON_MAX_LENGTH + 1))).toThrow(ValidationError);
	});
});
