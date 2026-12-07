import { ORIGIN } from '$app/env/private';
import { deliverEmail, emails } from '#lib/server/email.ts';
import { m } from '#lib/paraglide/messages.js';
import { baseLocale, isLocale } from '#lib/paraglide/runtime.js';
import type { InvitationMailer } from '../application/ports/invitation-mailer.ts';
import { INVITATION_LIFETIME_DAYS, type InvitedRole } from '../domain/invitation.ts';

/**
 * The invitation emails (src/lib/server/emails/templates.ts), in the language each event
 * carries, sent as plain text and HTML.
 */
export function makeSmtpInvitationMailer(): InvitationMailer {
	const roleName = (role: InvitedRole, requested: string) => {
		const locale = isLocale(requested) ? requested : baseLocale;
		return role === 'admin' ? m.role_admin({}, { locale }) : m.role_member({}, { locale });
	};
	const link = (path: `/${string}`) => new URL(path, ORIGIN).href;

	return {
		sendInvitation: (event) =>
			deliverEmail(
				event.email,
				emails.invitation(
					{
						inviter: event.inviter.name,
						workspace: event.workspaceName,
						role: roleName(event.role, event.locale),
						email: event.email,
						days: INVITATION_LIFETIME_DAYS
					},
					link(`/invitations/${event.invitationId}`),
					event.locale
				)
			),

		sendUndeliverableNotice: (event) =>
			deliverEmail(
				event.inviter.email,
				emails.invitationUndeliverable(
					event.inviter,
					{ email: event.email, workspace: event.workspaceName },
					link('/members'),
					event.locale
				)
			)
	};
}
