import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { memberId, role } from '../../domain/member.ts';
import { canChangeRole } from '../../domain/member-policy.ts';
import type { MemberRepository } from '../ports/member-repository.ts';

/** Gives a member of the actor's workspace another role, if the policy lets the actor. */
export function makeChangeMemberRole({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		memberRepository: Pick<MemberRepository, 'lockOwners' | 'getInWorkspace' | 'setRole'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
}) {
	return async (actor: Actor, input: { memberId: string; role: string }) => {
		const id = memberId(input.memberId);
		const to = role(input.role);

		await unitOfWork.run(async ({ memberRepository, events }) => {
			// Counted, and held, before anything is decided: see member-policy.ts.
			const owners = await memberRepository.lockOwners(actor.workspace.id);
			const member = await memberRepository.getInWorkspace(actor.workspace.id, id);
			if (!member) throw new NotFoundError('Member');
			if (!canChangeRole(actor, member, to, owners)) {
				throw new ForbiddenError(`Not allowed to make this ${member.role} ${to}`);
			}
			if (member.role === to) return;
			await memberRepository.setRole(member.id, to);
			await events.record({
				type: 'workspaces.member_role_changed',
				workspaceId: member.workspaceId,
				member: { id: member.userId, name: member.name },
				from: member.role,
				to,
				actor: { id: actor.id, name: actor.name }
			});
		});
	};
}
