import { describe, expect, test, vi } from 'vitest';
import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { fakeUnitOfWork, testActor, workspaceA } from '#lib/server/shared/testing.ts';
import type { Member } from '../../domain/member.ts';
import { makeChangeMemberRole } from './change-member-role.ts';

const owner = testActor('Olu', 'owner');
const memberId = '01a23c2d-0000-7000-8000-000000000001';

function setup(role: WorkspaceRole | undefined, owners: number) {
	const found = role && ({ id: memberId, workspaceId: workspaceA, userId: 'sam', role } as Member);
	const memberRepository = {
		lockOwners: vi.fn(() => Promise.resolve(owners)),
		getInWorkspace: vi.fn(() => Promise.resolve(found)),
		setRole: vi.fn(() => Promise.resolve())
	};
	const changeMemberRole = makeChangeMemberRole({
		unitOfWork: fakeUnitOfWork({ memberRepository })
	});
	return { changeMemberRole, memberRepository };
}

describe("changing a member's role", () => {
	test('saves the new role when the policy allows it', async () => {
		const { changeMemberRole, memberRepository } = setup('member', 1);
		await changeMemberRole(owner, { memberId, role: 'admin' });
		expect(memberRepository.lockOwners).toHaveBeenCalledWith(owner.workspace.id);
		expect(memberRepository.setRole).toHaveBeenCalledWith(memberId, 'admin');
	});

	test('is refused for the last owner', async () => {
		const { changeMemberRole, memberRepository } = setup('owner', 1);
		await expect(changeMemberRole(owner, { memberId, role: 'admin' })).rejects.toBeInstanceOf(
			ForbiddenError
		);
		expect(memberRepository.setRole).not.toHaveBeenCalled();
	});

	test('is not found for someone outside the workspace', async () => {
		const { changeMemberRole } = setup(undefined, 1);
		await expect(changeMemberRole(owner, { memberId, role: 'admin' })).rejects.toBeInstanceOf(
			NotFoundError
		);
	});
});
