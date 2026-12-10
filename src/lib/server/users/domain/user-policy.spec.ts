import { describe, expect, test } from 'vitest';
import type { UserId } from '#lib/server/shared/ids.ts';
import { testStaff } from '#lib/server/shared/testing.ts';
import { canBan } from './user-policy.ts';

const staff = testStaff('Sam');

describe('whom staff may ban', () => {
	test('anyone who is not staff', () => {
		expect(canBan(staff, { id: 'ada' as UserId, isStaff: false })).toBe(true);
	});

	test('not themselves', () => {
		expect(canBan(staff, { id: staff.id, isStaff: true })).toBe(false);
	});

	test('not other staff', () => {
		expect(canBan(staff, { id: 'kim' as UserId, isStaff: true })).toBe(false);
	});
});
