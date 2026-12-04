import { describe, expect, test, vi } from 'vitest';
import type { WorkspaceRole } from '#lib/server/shared/actor.ts';
import { ForbiddenError } from '#lib/server/shared/errors.ts';
import { fakeEventRecorder, fakeUnitOfWork, testActor } from '#lib/server/shared/testing.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import type { Member } from '../../domain/member.ts';
import { makeLeaveWorkspace } from './leave-workspace.ts';

const memberId = '01a23c2d-0000-7000-8000-000000000001';

function setup(role: WorkspaceRole, { owners = 1, workspaces = 2 } = {}) {
	const actor = testActor('Sam', role);
	const memberRepository = {
		lockOwners: vi.fn(() => Promise.resolve(owners)),
		getByUser: vi.fn(() =>
			Promise.resolve({ id: memberId, workspaceId: actor.workspace.id, role } as Member)
		),
		countWorkspacesOf: vi.fn(() => Promise.resolve(workspaces)),
		remove: vi.fn(() => Promise.resolve())
	};
	const events = fakeEventRecorder<WorkspaceEvent>();
	const leaveWorkspace = makeLeaveWorkspace({
		unitOfWork: fakeUnitOfWork({ memberRepository, events })
	});
	return { actor, leaveWorkspace, memberRepository, events: events.events };
}

describe('leaving a workspace', () => {
	test('removes the actor from it, and records it', async () => {
		const { actor, leaveWorkspace, memberRepository, events } = setup('member');
		await leaveWorkspace(actor);
		expect(memberRepository.remove).toHaveBeenCalledWith(memberId);
		expect(events).toEqual([
			{
				type: 'workspaces.member_left',
				workspaceId: actor.workspace.id,
				role: 'member',
				actor: { id: actor.id, name: 'Sam' }
			}
		]);
	});

	test('is refused to the last owner, and in the only workspace someone has', async () => {
		for (const { role, owners, workspaces } of [
			{ role: 'owner' as const, owners: 1, workspaces: 2 },
			{ role: 'member' as const, owners: 1, workspaces: 1 }
		]) {
			const { actor, leaveWorkspace, memberRepository } = setup(role, { owners, workspaces });
			await expect(leaveWorkspace(actor)).rejects.toBeInstanceOf(ForbiddenError);
			expect(memberRepository.remove).not.toHaveBeenCalled();
		}
	});
});
