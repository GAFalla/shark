import type { Clock } from '#lib/server/shared/clock.ts';
import type { InvitationSent } from '../../domain/events.ts';
import { isOpen } from '../../domain/invitation.ts';
import type { InvitationMailer } from '../ports/invitation-mailer.ts';
import type { InvitationRepository } from '../ports/invitation-repository.ts';

/**
 * Reacts to `InvitationSent` by emailing the invitation. It takes the event, not an actor:
 * nobody is waiting on it, and the outbox retries it when the mailer throws.
 */
export function makeEmailInvitation({
	invitationRepository,
	invitationMailer,
	now
}: {
	invitationRepository: Pick<InvitationRepository, 'get'>;
	invitationMailer: Pick<InvitationMailer, 'sendInvitation'>;
	now: Clock;
}) {
	return async (event: InvitationSent) => {
		const invitation = await invitationRepository.get(event.invitationId);
		// Answered, cancelled, expired or sent again since: this email would be out of date.
		const current =
			invitation &&
			isOpen(invitation, now()) &&
			invitation.expiresAt.toISOString() === event.expiresAt;
		if (current) await invitationMailer.sendInvitation(event);
	};
}
