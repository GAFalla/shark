import type { InvitationSent, InvitationUndeliverable } from '../../domain/events.ts';

// The emails about invitations. The adapter writes them, in the language the event carries, and
// waits until the mail server has them: when it throws, the outbox tries again.

export type InvitationMailer = {
	/** Invites the person, with a link to answer. */
	sendInvitation(event: InvitationSent): Promise<void>;
	/** Tells the inviter their invitation did not arrive. */
	sendUndeliverableNotice(event: InvitationUndeliverable): Promise<void>;
};
