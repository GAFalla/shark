import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import type { EventRecorder } from '#lib/server/shared/events.ts';
import type { UnitOfWork } from '#lib/server/shared/unit-of-work.ts';
import type { WorkspaceEvent } from '../../domain/events.ts';
import { invitationId } from '../../domain/invitation.ts';
import { canCancelInvitation } from '../../domain/invitation-policy.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/** Cancels one of the workspace's pending invitations, so its link stops working. */
export function makeCancelInvitation({
	unitOfWork
}: {
	unitOfWork: UnitOfWork<{
		invitationRepository: Pick<InvitationRepository, 'getInWorkspace' | 'close'>;
		events: EventRecorder<WorkspaceEvent>;
	}>;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const id = invitationId(input.id);

		await unitOfWork.run(async ({ invitationRepository, events }) => {
			const invitation = await invitationRepository.getInWorkspace(actor.workspace.id, id);
			if (!invitation) throw new NotFoundError('Invitation');
			if (!canCancelInvitation(actor, invitation)) {
				throw new ForbiddenError('Not allowed to cancel invitations');
			}
			// One that was answered in the meantime stays answered.
			if (!(await invitationRepository.close(invitation.id, 'canceled'))) return;
			await events.record({
				type: 'workspaces.invitation_canceled',
				invitationId: invitation.id,
				workspaceId: invitation.workspaceId,
				email: invitation.email,
				actor: { id: actor.id, name: actor.name }
			});
		});
	};
}
