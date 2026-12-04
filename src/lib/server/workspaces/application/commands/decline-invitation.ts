import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { invitationId } from '../../domain/invitation.ts';
import { isInvitee } from '../../domain/invitation-policy.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/** Declines an invitation addressed to the actor. */
export function makeDeclineInvitation({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		invitationRepository: Pick<InvitationRepository, 'get' | 'close'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const id = invitationId(input.id);

		await unitOfWork.run(async ({ invitationRepository, events }) => {
			const invitation = await invitationRepository.get(id);
			if (!invitation || !isInvitee(actor, invitation)) throw new NotFoundError('Invitation');
			// One that is no longer pending has nothing left to decline.
			if (!(await invitationRepository.close(invitation.id, 'rejected'))) return;
			await events.record({
				type: 'workspaces.invitation_declined',
				invitationId: invitation.id,
				workspaceId: invitation.workspaceId,
				actor: { id: actor.id, name: actor.name }
			});
		});
	};
}
