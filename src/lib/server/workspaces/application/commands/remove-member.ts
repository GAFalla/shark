import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import { memberId } from '../../domain/member.ts';
import { canRemoveMember } from '../../domain/member-policy.ts';
import type { MemberRepository } from '../ports/member-repository.ts';

/**
 * Removes a member from the actor's workspace, if the policy lets the actor. The person keeps
 * their account and their other workspaces; their notes here stay.
 */
export function makeRemoveMember({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		memberRepository: Pick<MemberRepository, 'lockOwners' | 'getInWorkspace' | 'remove'>;
	}>;
}) {
	return async (actor: Actor, input: { memberId: string }) => {
		const id = memberId(input.memberId);

		return unitOfWork.run(async ({ memberRepository }) => {
			const owners = await memberRepository.lockOwners(actor.workspace.id);
			const member = await memberRepository.getInWorkspace(actor.workspace.id, id);
			if (!member) throw new NotFoundError('Member');
			if (!canRemoveMember(actor, member, owners)) {
				throw new ForbiddenError(`Not allowed to remove this ${member.role}`);
			}
			await memberRepository.remove(member.id);
		});
	};
}
