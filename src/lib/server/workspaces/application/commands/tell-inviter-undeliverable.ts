import type { InvitationUndeliverable } from '../../domain/events.ts';
import type { InvitationMailer } from '../ports/invitation-mailer.ts';

/** Reacts to `InvitationUndeliverable` by telling the inviter, by email. */
export function makeTellInviterUndeliverable({
	invitationMailer
}: {
	invitationMailer: Pick<InvitationMailer, 'sendUndeliverableNotice'>;
}) {
	return (event: InvitationUndeliverable) => invitationMailer.sendUndeliverableNotice(event);
}
