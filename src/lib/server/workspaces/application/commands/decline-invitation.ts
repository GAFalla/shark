import type { Actor } from '#lib/server/shared/actor.ts';
import { NotFoundError } from '#lib/server/shared/errors.ts';
import { invitationId } from '../../domain/invitation.ts';
import { isInvitee } from '../../domain/invitation-policy.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/** Declines an invitation addressed to the actor. */
export function makeDeclineInvitation({
	invitationRepository
}: {
	invitationRepository: Pick<InvitationRepository, 'get' | 'close'>;
}) {
	return async (actor: Actor, input: { id: string }) => {
		const invitation = await invitationRepository.get(invitationId(input.id));
		if (!invitation || !isInvitee(actor, invitation)) throw new NotFoundError('Invitation');
		// One that is no longer pending has nothing left to decline.
		await invitationRepository.close(invitation.id, 'rejected');
	};
}
