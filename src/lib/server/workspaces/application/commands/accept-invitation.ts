import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import { NotFoundError, ValidationError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { IdGenerator, WorkspaceId } from '#lib/server/shared/ids.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { invitationId, isOpen } from '../../domain/invitation.ts';
import { isInvitee } from '../../domain/invitation-policy.ts';
import { memberId } from '../../domain/member.ts';
import type { CurrentSession } from '../ports/current-session.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';
import type { MemberRepository } from '../ports/member-repository.ts';

/**
 * Accepts an invitation addressed to the actor: they join its workspace with its role, and
 * switch to it. Someone who is already a member keeps the role they have.
 */
export function makeAcceptInvitation({
	unitOfWork,
	currentSession,
	newId,
	now
}: {
	unitOfWork: UnitOfWork<{
		invitationRepository: Pick<InvitationRepository, 'get' | 'close'>;
		memberRepository: Pick<MemberRepository, 'getByUser' | 'add'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
	currentSession: CurrentSession;
	newId: IdGenerator;
	now: Clock;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const workspaceId: WorkspaceId = await unitOfWork.run(
			async ({ invitationRepository, memberRepository, events }) => {
				const invitation = await invitationRepository.get(invitationId(input.id));
				// Someone else's invitation and one that does not exist look the same.
				if (!invitation || !isInvitee(actor, invitation)) throw new NotFoundError('Invitation');
				// Closing it first holds its row, so it cannot be accepted twice at once.
				if (
					!isOpen(invitation, now()) ||
					!(await invitationRepository.close(invitation.id, 'accepted'))
				) {
					throw new ValidationError('The invitation can no longer be accepted');
				}

				const existing = await memberRepository.getByUser(invitation.workspaceId, actor.id);
				if (!existing) {
					await memberRepository.add({
						id: memberId(newId()),
						workspaceId: invitation.workspaceId,
						userId: actor.id,
						role: invitation.role
					});
				}
				await events.record({
					type: 'workspaces.invitation_accepted',
					invitationId: invitation.id,
					workspaceId: invitation.workspaceId,
					role: invitation.role,
					joined: !existing,
					actor: { id: actor.id, name: actor.name }
				});
				return invitation.workspaceId;
			}
		);
		await currentSession.setActiveWorkspace(workspaceId);
	};
}
