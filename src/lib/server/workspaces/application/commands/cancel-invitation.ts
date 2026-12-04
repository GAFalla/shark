import type { Actor } from '#lib/server/shared/actor.ts';
import { ForbiddenError, NotFoundError } from '#lib/server/shared/errors.ts';
import { invitationId } from '../../domain/invitation.ts';
import { canCancelInvitation } from '../../domain/invitation-policy.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/** Cancels one of the workspace's pending invitations, so its link stops working. */
export function makeCancelInvitation({
	invitationRepository
}: {
	invitationRepository: Pick<InvitationRepository, 'getInWorkspace' | 'close'>;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const invitation = await invitationRepository.getInWorkspace(
			actor.workspace.id,
			invitationId(input.id)
		);
		if (!invitation) throw new NotFoundError('Invitation');
		if (!canCancelInvitation(actor, invitation)) {
			throw new ForbiddenError('Not allowed to cancel invitations');
		}
		// One that was answered in the meantime stays answered.
		await invitationRepository.close(invitation.id, 'canceled');
	};
}
