import { ORIGIN } from '$app/env/private';
import { deliverEmail } from '#lib/server/email.ts';
import { m } from '#lib/paraglide/messages.js';
import { baseLocale, isLocale } from '#lib/paraglide/runtime.js';
import type { AccountMailer } from '../application/ports/account-mailer.ts';

/** The account emails, written with messages/ in the language each event carries. */
export function makeSmtpAccountMailer(): AccountMailer {
	return {
		sendPasswordChanged: (event) => {
			const locale = isLocale(event.locale) ? event.locale : baseLocale;
			// The time with its zone, since the server's clock may not be the reader's.
			// (Spelt out: the dateStyle and timeStyle shorthands cannot be combined with a zone name.)
			const time = new Intl.DateTimeFormat(locale, {
				year: 'numeric',
				month: 'long',
				day: 'numeric',
				hour: 'numeric',
				minute: '2-digit',
				timeZone: 'UTC',
				timeZoneName: 'short'
			}).format(new Date(event.changedAt));

			return deliverEmail({
				to: event.email,
				subject: m.email_password_changed_subject({}, { locale }),
				text: m.email_password_changed_body(
					{
						name: event.actor.name,
						time,
						url: new URL('/forgot-password', ORIGIN).href
					},
					{ locale }
				)
			});
		}
	};
}
