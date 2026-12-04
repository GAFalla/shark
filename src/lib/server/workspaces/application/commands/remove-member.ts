import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { memberId } from '../../domain/member.ts';
import { canRemoveMember } from '../../domain/member-policy.ts';
import type { MemberRepository } from '../ports/member-repository.ts';

/**
 * Removes someone else from the actor's workspace, if the policy lets the actor. The person
 * keeps their account and their other workspaces; their notes here stay. To remove yourself,
 * leave (leave-workspace.ts).
 */
export function makeRemoveMember({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		memberRepository: Pick<MemberRepository, 'lockOwners' | 'getInWorkspace' | 'remove'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
}) {
	return async (actor: Actor, input: { memberId: string }) => {
		const id = memberId(input.memberId);

		await unitOfWork.run(async ({ memberRepository, events }) => {
			const owners = await memberRepository.lockOwners(actor.workspace.id);
			const member = await memberRepository.getInWorkspace(actor.workspace.id, id);
			if (!member) throw new NotFoundError('Member');
			if (!canRemoveMember(actor, member, owners)) {
				throw new ForbiddenError(`Not allowed to remove this ${member.role}`);
			}
			await memberRepository.remove(member.id);
			await events.record({
				type: 'workspaces.member_removed',
				workspaceId: member.workspaceId,
				member: { id: member.userId, name: member.name },
				role: member.role,
				actor: { id: actor.id, name: actor.name }
			});
		});
	};
}
