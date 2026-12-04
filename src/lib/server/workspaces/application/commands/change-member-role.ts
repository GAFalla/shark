import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import { memberId, role } from '../../domain/member.ts';
import { canChangeRole } from '../../domain/member-policy.ts';
import type { MemberRepository } from '../ports/member-repository.ts';

/** Gives a member of the actor's workspace another role, if the policy lets the actor. */
export function makeChangeMemberRole({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		memberRepository: Pick<MemberRepository, 'lockOwners' | 'getInWorkspace' | 'setRole'>;
	}>;
}) {
	return async (actor: Actor, input: { memberId: string; role: string }) => {
		const id = memberId(input.memberId);
		const to = role(input.role);

		return unitOfWork.run(async ({ memberRepository }) => {
			// Counted, and held, before anything is decided: see member-policy.ts.
			const owners = await memberRepository.lockOwners(actor.workspace.id);
			const member = await memberRepository.getInWorkspace(actor.workspace.id, id);
			if (!member) throw new NotFoundError('Member');
			if (!canChangeRole(actor, member, to, owners)) {
				throw new ForbiddenError(`Not allowed to make this ${member.role} ${to}`);
			}
			if (member.role !== to) await memberRepository.setRole(member.id, to);
		});
	};
}
