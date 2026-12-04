import { ORIGIN } from '$app/env/private';
import { deliverEmail } from '#lib/server/email.ts';
import { m } from '#lib/paraglide/messages.js';
import { baseLocale, isLocale } from '#lib/paraglide/runtime.js';
import type { InvitationMailer } from '../application/ports/invitation-mailer.ts';
import { INVITATION_LIFETIME_DAYS, type InvitedRole } from '../domain/invitation.ts';

/**
 * The invitation emails, written with messages/ in the language each event carries (the app's
 * own language if that one has since been removed), and sent over SMTP.
 */
export function makeSmtpInvitationMailer(): InvitationMailer {
	const options = (locale: string) => ({ locale: isLocale(locale) ? locale : baseLocale });
	const roleName = (role: InvitedRole, locale: string) =>
		role === 'admin' ? m.role_admin({}, options(locale)) : m.role_member({}, options(locale));
	const link = (path: `/${string}`) => new URL(path, ORIGIN).href;

	return {
		sendInvitation: (event) =>
			deliverEmail({
				to: event.email,
				subject: m.email_invitation_subject(
					{ inviter: event.inviter.name, workspace: event.workspaceName },
					options(event.locale)
				),
				text: m.email_invitation_body(
					{
						inviter: event.inviter.name,
						workspace: event.workspaceName,
						role: roleName(event.role, event.locale),
						email: event.email,
						days: INVITATION_LIFETIME_DAYS,
						url: link(`/invitations/${event.invitationId}`)
					},
					options(event.locale)
				)
			}),

		sendUndeliverableNotice: (event) =>
			deliverEmail({
				to: event.inviter.email,
				subject: m.email_invitation_undeliverable_subject(
					{ email: event.email },
					options(event.locale)
				),
				text: m.email_invitation_undeliverable_body(
					{
						name: event.inviter.name,
						email: event.email,
						workspace: event.workspaceName,
						url: link('/members')
					},
					options(event.locale)
				)
			})
	};
}
