import { describe, expect, test } from 'vitest';
import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import { testActor, workspaceA, workspaceB } from '#lib/server/shared/testing.ts';
import type { Member } from './member.ts';
import { canChangeRole, canRemoveMember, leaveBlocker } from './member-policy.ts';

const member = (role: WorkspaceRole, workspaceId = workspaceA): Member => ({
	id: '01a23c2d-0000-7000-8000-000000000001' as Member['id'],
	workspaceId,
	userId: 'sam' as Member['userId'],
	name: 'Sam',
	role
});

const owner = testActor('Olu', 'owner');
const admin = testActor('Ari', 'admin');
const plain = testActor('Mo', 'member');

describe('changing a role', () => {
	test('owners may give any role', () => {
		expect(canChangeRole(owner, member('member'), 'owner', 1)).toBe(true);
		expect(canChangeRole(owner, member('owner'), 'admin', 2)).toBe(true);
	});

	test('admins may change admins and members, but not make or change owners', () => {
		expect(canChangeRole(admin, member('member'), 'admin', 1)).toBe(true);
		expect(canChangeRole(admin, member('member'), 'owner', 1)).toBe(false);
		expect(canChangeRole(admin, member('owner'), 'member', 2)).toBe(false);
	});

	test('members may change nobody', () => {
		expect(canChangeRole(plain, member('member'), 'admin', 1)).toBe(false);
	});

	test('the last owner stays an owner', () => {
		expect(canChangeRole(owner, member('owner'), 'admin', 1)).toBe(false);
	});

	test("only in the actor's own workspace", () => {
		expect(canChangeRole(owner, member('member', workspaceB), 'admin', 1)).toBe(false);
	});
});

describe('removing a member', () => {
	test('owners and admins may remove members and admins', () => {
		expect(canRemoveMember(owner, member('admin'), 1)).toBe(true);
		expect(canRemoveMember(admin, member('member'), 1)).toBe(true);
		expect(canRemoveMember(plain, member('member'), 1)).toBe(false);
	});

	test('only owners may remove an owner, and never the last one', () => {
		expect(canRemoveMember(admin, member('owner'), 2)).toBe(false);
		expect(canRemoveMember(owner, member('owner'), 2)).toBe(true);
		expect(canRemoveMember(owner, member('owner'), 1)).toBe(false);
	});
});

describe('leaving', () => {
	test('nobody removes themselves: they leave instead', () => {
		expect(canRemoveMember(owner, { ...member('admin'), userId: owner.id }, 2)).toBe(false);
	});

	test('the last owner must hand ownership on first', () => {
		expect(leaveBlocker('owner', 1, 3)).toBe('last-owner');
		expect(leaveBlocker('owner', 2, 3)).toBeUndefined();
	});

	test('nobody leaves their only workspace', () => {
		expect(leaveBlocker('member', 1, 1)).toBe('only-workspace');
		expect(leaveBlocker('member', 1, 2)).toBeUndefined();
	});
});
