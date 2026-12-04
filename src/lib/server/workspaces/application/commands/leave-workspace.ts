import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { leaveBlocker } from '../../domain/member-policy.ts';
import type { MemberRepository } from '../ports/member-repository.ts';

/**
 * Takes the actor out of the workspace they are working in. Their next request finds them in
 * another of their workspaces.
 */
export function makeLeaveWorkspace({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		memberRepository: Pick<
			MemberRepository,
			'lockOwners' | 'getByUser' | 'countWorkspacesOf' | 'remove'
		>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
}) {
	return async (actor: Actor) => {
		const workspaceId = actor.workspace.id;

		await unitOfWork.run(async ({ memberRepository, events }) => {
			// Counted, and held, before anything is decided: see member-policy.ts.
			const owners = await memberRepository.lockOwners(workspaceId);
			const member = await memberRepository.getByUser(workspaceId, actor.id);
			if (!member) throw new NotFoundError('Membership');

			const workspaces = await memberRepository.countWorkspacesOf(actor.id);
			const blocker = leaveBlocker(member.role, owners, workspaces);
			if (blocker) throw new ForbiddenError(`Cannot leave: ${blocker}`);

			await memberRepository.remove(member.id);
			await events.record({
				type: 'workspaces.member_left',
				workspaceId,
				role: member.role,
				actor: { id: actor.id, name: actor.name }
			});
		});
	};
}
