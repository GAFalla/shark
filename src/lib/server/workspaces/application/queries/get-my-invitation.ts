import type { Actor } from '#lib/server/shared/actor.ts';
import type { Clock } from '#lib/server/shared/clock.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { invitationId, isOpen } from '../../domain/invitation.ts';
import { isInvitee } from '../../domain/invitation-policy.ts';
import type { InvitationReadModel } from '../ports/invitation-read-model.ts';

/** An invitation addressed to the actor, and whether it can still be answered. */
export function makeGetMyInvitation({
	invitationReadModel,
	now
}: {
	invitationReadModel: Pick<InvitationReadModel, 'get'>;
	now: Clock;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const invitation = await invitationReadModel.get(invitationId(input.id));
		// Someone else's invitation and one that does not exist look the same.
		if (!invitation || !isInvitee(actor, invitation)) throw new NotFoundError('Invitation');

		const { id, workspaceName, inviterName, role, expiresAt, status } = invitation;
		const state = isOpen(invitation, now()) ? 'open' : status === 'pending' ? 'expired' : status;
		return { id, workspaceName, inviterName, role, expiresAt, state };
	};
}
