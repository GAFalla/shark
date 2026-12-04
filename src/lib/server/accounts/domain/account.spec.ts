import { describe, expect, test } from 'vitest';
import { ValidationError } from '#lib/server/shared/errors.ts';
import { workspaceA, workspaceB } from '#lib/server/shared/testing.ts';
import { personName, type AccountMembership } from './account.ts';
import { deletedWithAccount, deletionBlockers } from './account-policy.ts';

describe("a person's name", () => {
	test('is trimmed, and cannot be empty or too long', () => {
		expect(personName('  Ada ')).toBe('Ada');
		expect(() => personName(' ')).toThrow(ValidationError);
		expect(() => personName('a'.repeat(101))).toThrow(ValidationError);
	});
});

describe('deleting an account', () => {
	const membership = (changes: Partial<AccountMembership>): AccountMembership => ({
		workspaceId: workspaceA,
		workspaceName: 'Acme',
		role: 'member',
		owners: 1,
		members: 2,
		...changes
	});

	test('is stopped by a workspace it is the only owner of, with others in it', () => {
		const sole = membership({ role: 'owner', owners: 1, members: 3 });
		expect(deletionBlockers([sole])).toEqual([sole]);
		expect(deletionBlockers([membership({ role: 'owner', owners: 2, members: 3 })])).toEqual([]);
		expect(deletionBlockers([membership({ role: 'admin' })])).toEqual([]);
	});

	test('takes the workspaces nobody else is in with it', () => {
		const alone = membership({ workspaceId: workspaceB, role: 'owner', members: 1 });
		expect(deletionBlockers([alone])).toEqual([]);
		expect(deletedWithAccount([alone, membership({})])).toEqual([alone]);
	});
});
